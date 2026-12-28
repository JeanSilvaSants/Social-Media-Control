// Liga o app ao Supabase. O index.html foi feito para o Claude e pede tudo por
// window.claude.use('db' | 'assets' | 'downloads'): aqui essas três partes são
// recriadas com o banco, os arquivos e o login do Supabase.
(() => {
  // Endereço e chave pública: podem ficar no site. Quem protege os dados é o login,
  // junto com as regras do banco (supabase/base.sql). Nunca coloque aqui a chave secreta.
  const URL_PROJETO = 'https://qxkdguaehojsuzccmuvx.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_bqjl5Dop5jXGsCfYGvmI1Q_dWa2k3WP';
  const BALDE = 'arquivos';
  const VALIDADE = 8 * 3600; // segundos que um link de arquivo funciona

  const sb = supabase.createClient(URL_PROJETO, CHAVE_PUBLICA);
  const certo = ({ data, error }) => { if (error) throw error; return data; };

  /* ---------- arquivos ---------- */
  const links = new Map(); // id do arquivo -> { url, ate }
  window.arquivoURL = id => links.get(id)?.url || '';

  async function assina(ids) {
    const margem = Date.now() + VALIDADE * 500; // renova na metade da validade
    const faltam = [...new Set(ids)].filter(id => id && !(links.get(id)?.ate > margem));
    if (!faltam.length) return;
    const r = certo(await sb.storage.from(BALDE).createSignedUrls(faltam, VALIDADE));
    for (const x of r) if (x.signedUrl) links.set(x.path, { url: x.signedUrl, ate: Date.now() + VALIDADE * 1000 });
  }
  const idsDaPeca = k => [k.capa, k.video, ...(k.imagens || []), ...(k.extras || []).map(x => x?.id)];

  const assets = {
    async upload(arquivo) {
      const id = crypto.randomUUID();
      certo(await sb.storage.from(BALDE).upload(id, arquivo, { contentType: arquivo.type, cacheControl: '31536000' }));
      await assina([id]);
      return { id, url: window.arquivoURL(id), sizeBytes: arquivo.size, contentType: arquivo.type };
    }
  };

  const downloads = {
    async save({ filename, data }) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  };

  /* ---------- banco ---------- */
  const ouvintes = new Map(); // coleção -> [{ avisa, erro, abriu }]
  const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
  const junta = (a, b) => {
    const r = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = objeto(v) && objeto(r[k]) ? junta(r[k], v) : v;
    return r;
  };

  const guardado = new Map(); // coleção -> Map(id -> dados), o que está na tela
  async function mostra(colecao) {
    const m = guardado.get(colecao);
    if (colecao === 'pecas') await assina([...m.values()].flatMap(idsDaPeca)).catch(console.error);
    const docs = [...m].map(([id, dados]) => ({ id, exists: true, data: () => dados }));
    for (const o of ouvintes.get(colecao) || []) { o.abriu = true; o.avisa({ docs, metadata: { fromCache: false } }); }
  }
  // Depois de gravar, atualiza a tela sem buscar tudo de novo.
  async function aplica(colecao, id, dados) {
    pedidos.set(colecao, (pedidos.get(colecao) || 0) + 1); // descarta busca que começou antes
    const m = guardado.get(colecao);
    if (!m) return recarrega(colecao);
    dados ? m.set(id, dados) : m.delete(id);
    await mostra(colecao);
  }

  const pedidos = new Map(); // coleção -> número do último pedido, para ignorar resposta atrasada
  async function recarrega(colecao) {
    const lista = ouvintes.get(colecao) || [], n = (pedidos.get(colecao) || 0) + 1;
    pedidos.set(colecao, n);
    try {
      const linhas = certo(await sb.from('documentos').select('id,dados').eq('colecao', colecao).order('id'));
      if (pedidos.get(colecao) !== n) return;
      guardado.set(colecao, new Map(linhas.map(l => [l.id, l.dados])));
      await mostra(colecao);
    } catch (e) {
      console.error(e);
      // Se já abriu uma vez, mantém na tela o que tem.
      if (pedidos.get(colecao) === n) for (const o of lista) if (!o.abriu) o.erro?.(e);
    }
  }

  function doc(caminho) {
    const [colecao, id] = caminho.split('/');
    const alvo = q => q.eq('colecao', colecao).eq('id', id);
    const le = async () => certo(await alvo(sb.from('documentos').select('dados')).maybeSingle())?.dados;
    return {
      id,
      async get() { const d = await le(); return { id, exists: !!d, data: () => d }; },
      async set(dados) {
        certo(await sb.from('documentos').upsert({ colecao, id, dados }));
        await aplica(colecao, id, dados);
      },
      async update(parte) {
        const d = await le();
        if (!d) throw new Error('Documento não existe: ' + caminho);
        const dados = junta(d, parte);
        certo(await alvo(sb.from('documentos').update({ dados })).select('id').single());
        await aplica(colecao, id, dados);
      },
      async delete() {
        certo(await alvo(sb.from('documentos').delete()));
        await aplica(colecao, id, null);
      }
    };
  }

  const db = {
    doc,
    collection(colecao) {
      const c = {
        limit: () => c, // o Supabase já devolve no máximo 1000
        doc: id => doc(`${colecao}/${id || crypto.randomUUID()}`),
        onSnapshot(avisa, erro) {
          ouvintes.set(colecao, [...(ouvintes.get(colecao) || []), { avisa, erro, abriu: false }]);
          recarrega(colecao);
        }
      };
      return c;
    }
  };
  // Ao voltar para a página, busca o que mudou em outro aparelho.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const c of ouvintes.keys()) recarrega(c); });

  /* ---------- login ---------- */
  let entrou;
  const dentro = new Promise(r => { entrou = r; });
  window.claude = { use: async nome => { await dentro; return { db, assets, downloads }[nome] ?? null; } };

  function telaDeLogin() {
    const t = document.createElement('div');
    t.id = 'entrada';
    t.innerHTML = `<style>
      #entrada{position:fixed;inset:0;z-index:50;background:var(--cereja);display:grid;place-items:center;padding:16px;overflow:auto}
      #entrada form{background:var(--creme);border:3px solid var(--tinta);width:min(420px,100%);padding:0 0 20px}
      #entrada h1{background:var(--rosa);border-bottom:3px solid var(--tinta);padding:18px 20px 14px;font-size:34px}
      #entrada label,#entrada button,#entrada p{margin-inline:20px}
    </style>
    <form><h1>Entrar no app</h1>
      <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
      <p class="erro" role="alert" hidden></p>
      <button class="forte">Entrar</button></form>`;
    document.body.append(t);
    document.body.style.overflow = 'hidden';
    const f = t.querySelector('form'), erro = f.querySelector('.erro'), b = f.querySelector('button');
    f.onsubmit = async e => {
      e.preventDefault();
      erro.hidden = true; b.disabled = true; b.textContent = 'Entrando…';
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value });
      b.disabled = false; b.textContent = 'Entrar';
      if (error) {
        erro.textContent = error.code === 'invalid_credentials' ? 'E-mail ou senha não conferem.'
          : error.status === 429 ? 'Muitas tentativas. Espere um pouco e tente de novo.'
          : 'Não consegui conectar. Confira a internet. Se o app ficou mais de uma semana parado, reative o projeto no painel do Supabase.';
        erro.hidden = false;
        return;
      }
      t.remove(); document.body.style.overflow = '';
      abre();
    };
  }

  function abre() {
    const s = document.createElement('button');
    s.textContent = 'Sair'; s.className = 'liso'; s.style.color = 'inherit';
    s.onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); };
    document.querySelector('footer').append(document.createElement('br'), s);
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.reload(); });
    entrou();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const { data } = await sb.auth.getSession();
    data.session ? abre() : telaDeLogin();
  });
})();

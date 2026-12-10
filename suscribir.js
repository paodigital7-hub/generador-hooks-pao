// Recibe nombre + correo desde los formularios del multilink,
// crea (o encuentra) el contacto en Systeme.io y le pone la etiqueta
// que corresponde. La etiqueta dispara la automatización de bienvenida.
//
// Variable de entorno necesaria en Vercel:
//   SYSTEME_API_KEY  -> tu clave de API pública de Systeme.io

const API = "https://api.systeme.io/api";

// Formulario -> nombre exacto de la etiqueta en Systeme
const ETIQUETAS = {
  "lista-espera": "lista-espera-content-room",
  "newsletter": "newsletter"
};

function headers() {
  return {
    "X-API-Key": process.env.SYSTEME_API_KEY,
    "Content-Type": "application/json",
    "Accept": "application/json"
  };
}

function lista(data) {
  if (Array.isArray(data)) return data;
  return (data && (data.items || data["hydra:member"])) || [];
}

async function buscarEtiqueta(nombre) {
  let url = `${API}/tags?limit=100`;
  for (let i = 0; i < 10 && url; i++) {
    const r = await fetch(url, { headers: headers() });
    if (!r.ok) throw new Error(`tags ${r.status}`);
    const data = await r.json();
    const tag = lista(data).find(t => (t.name || "").trim().toLowerCase() === nombre);
    if (tag) return tag.id;
    const items = lista(data);
    url = data && data.hasMore && items.length
      ? `${API}/tags?limit=100&startingAfter=${items[items.length - 1].id}`
      : null;
  }
  throw new Error(`No encontré la etiqueta "${nombre}" en Systeme`);
}

async function buscarContacto(email) {
  const r = await fetch(`${API}/contacts?email=${encodeURIComponent(email)}`, { headers: headers() });
  if (!r.ok) return null;
  const c = lista(await r.json())[0];
  return c ? c.id : null;
}

async function crearContacto(email, nombre) {
  const r = await fetch(`${API}/contacts`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      email,
      fields: nombre ? [{ slug: "first_name", value: nombre }] : []
    })
  });
  if (r.ok) return (await r.json()).id;
  // Si el correo ya existe en Systeme, lo buscamos
  const existente = await buscarContacto(email);
  if (existente) return existente;
  throw new Error(`contacts ${r.status}: ${await r.text()}`);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }
  if (!process.env.SYSTEME_API_KEY) {
    return res.status(500).json({ ok: false, error: "Falta SYSTEME_API_KEY" });
  }

  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }

  const { nombre = "", email = "", lista: form = "", website = "" } = body;

  // Campo trampa para bots: una persona nunca lo llena
  if (website) return res.status(200).json({ ok: true });

  const correo = String(email).trim().toLowerCase();
  const etiqueta = ETIQUETAS[form];
  if (!etiqueta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return res.status(400).json({ ok: false, error: "Revisa tu correo" });
  }

  try {
    const [contactId, tagId] = await Promise.all([
      crearContacto(correo, String(nombre).trim().slice(0, 80)),
      buscarEtiqueta(etiqueta)
    ]);
    const r = await fetch(`${API}/contacts/${contactId}/tags`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ tagId })
    });
    // Si ya tenía la etiqueta, Systeme puede responder con error: no pasa nada
    if (!r.ok && r.status !== 422) throw new Error(`tag ${r.status}: ${await r.text()}`);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ ok: false, error: "No se pudo guardar" });
  }
};

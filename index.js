const MU_API = "https://api.mangaupdates.com/v1";

export default {
  // Definiamo questa estensione come fornitore di manga
  type: "manga-provider", 
  id: "mangaupdates-source",
  name: "MangaUpdates Custom",

  // Funzione per cercare manga su MU quando li cerchi in Seanime
  async search(query) {
    const res = await fetch(`${MU_API}/series/search`, {
      method: 'POST',
      body: JSON.stringify({ search: query })
    });
    const data = await res.json();
    
    return data.results.map(m => ({
      id: m.series_id.toString(),
      title: m.title,
      image: m.image?.url,
      description: m.description
    }));
  },

  // Funzione per ottenere i dettagli di un manga specifico
  async getMetadata(id) {
    const res = await fetch(`${MU_API}/series/${id}`);
    const m = await res.json();

    return {
      id: m.series_id.toString(),
      title: m.title,
      image: m.image?.url,
      description: m.description,
      status: m.status,
      chapters: m.chapters
    };
  },

  // Logica di sincronizzazione della tua lista "Reading"
  async fetchUserList(api, config) {
    const token = config.mangaupdatesToken;
    const res = await fetch(`${MU_API}/lists/reading`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

    return data.results.map(entry => ({
      id: entry.series_id.toString(),
      progress: entry.chapter || 0,
      status: "reading"
    }));
  }
};
const MU_BASE = "https://api.mangaupdates.com/v1"

// ── Helpers ──────────────────────────────────────────────────────────────────
function mapStatus(s) {
    switch ((s || "").toLowerCase()) {
        case "complete":  return "FINISHED"
        case "hiatus":    return "HIATUS"
        case "cancelled": return "CANCELLED"
        default:          return "RELEASING"
    }
}

function mapFormat(t) {
    const lower = (t || "").toLowerCase()
    if (lower === "novel" || lower === "light novel") return "NOVEL"
    if (lower === "one shot")                          return "ONE_SHOT"
    return "MANGA"
}

function mapCountry(t) {
    const lower = (t || "").toLowerCase()
    if (lower === "manhwa") return "KR"
    if (lower === "manhua") return "CN"
    if (lower === "manfra") return "FR"
    return "JP"
}

function muToManga(s) {
    if (!s || !s.series_id) return null
    const genres = (s.genres || []).map((g) => (typeof g === "string" ? g : g.genre)).filter(Boolean)
    const tags = (s.categories || []).slice(0, 20).map((c, i) => {
        const name = c.series_categories_info?.category || c.category
        if (!name || typeof name !== "string") return null
        return {
            id: i,
            name,
            rank: Math.min(100, Math.max(1, Math.round((c.votes_plus || c.votes || 10) / 2))),
        }
    }).filter(Boolean)

    const synonyms = (s.associated || []).map((a) => a.title || a.name).filter((t) => typeof t === "string" && t !== s.title)
    const startYear = s.year ? parseInt(String(s.year), 10) : null
    const score = s.bayesian_rating ? Math.min(100, Math.round(parseFloat(s.bayesian_rating) * 10)) : null

    return {
        id: Number(s.series_id),
        siteUrl: s.url || `https://www.mangaupdates.com/series/${s.series_id}`,
        title: { romaji: s.title || "", english: s.title || "", native: s.title || "", userPreferred: s.title || "" },
        coverImage: { extraLarge: s.image?.url?.original || null, large: s.image?.url?.original || null, medium: s.image?.url?.thumb || null },
        description: s.description || "",
        status: mapStatus(s.status || ""),
        format: mapFormat(s.type || ""),
        averageScore: score,
        genres,
        tags,
        synonyms,
        countryOfOrigin: mapCountry(s.type || ""),
        startDate: { year: startYear, month: null, day: null },
        externalLinks: [{ id: 0, url: s.url || `https://www.mangaupdates.com/series/${s.series_id}`, site: "MangaUpdates", type: "INFO" }],
    }
}

// ── Provider ─────────────────────────────────────────────────────────────────
// Usiamo "export default class" per Seanime
export default class Provider {
    getSettings() {
        return {
            supportsAnime: false,
            supportsManga: true,
        }
    }

    async getManga(ids) {
        const results = []
        for (const id of ids) {
            try {
                const res = await fetch(`${MU_BASE}/series/${id}`)
                if (res.ok) results.push(muToManga(await res.json()))
            } catch (e) {}
        }
        return results
    }

    async getMangaDetails(id) {
        try {
            const res = await fetch(`${MU_BASE}/series/${id}`)
            return res.ok ? muToManga(await res.json()) : null
        } catch (e) { return null }
    }

    async listManga(search, page, perPage) {
        try {
            const body = { page: Math.max(1, page), perpage: Math.min(100, Math.max(1, perPage)) }
            if (search?.trim()) body.search = search.trim()

            const res = await fetch(`${MU_BASE}/series/search`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            })
            if (!res.ok) return { media: [], total: 0, page, totalPages: 1 }

            const data = await res.json()
            const media = (data.results || []).map((r) => muToManga(r.record)).filter(Boolean)
            return { media, total: data.total_hits || media.length, page: data.page || page, totalPages: Math.ceil((data.total_hits || 1) / perPage) }
        } catch (e) { return { media: [], total: 0, page, totalPages: 1 } }
    }
}

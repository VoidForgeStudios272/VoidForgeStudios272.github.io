
class URLLoader {
    constructor() {
        this.loadedScripts = new Map();
    }

    async load(url) {
        try {
            const parsed = new URL(url);

            if (!["https:", "http:"].includes(parsed.protocol)) {
                throw new Error("Only HTTP and HTTPS URLs are allowed");
            }

            const response = await fetch(parsed.href);

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status}`);
            }

            const source = await response.text();

            if (!source.trim()) {
                throw new Error("The script is empty");
            }

            // Execute external JavaScript
            const script = document.createElement("script");
            script.textContent = source;
            script.dataset.externalUrl = parsed.href;

            document.head.appendChild(script);

            this.loadedScripts.set(parsed.href, script);

            return {
                success: true,
                url: parsed.href
            };

        } catch (error) {
            console.error("[URLLoader]", error);

            return {
                success: false,
                error: error.message
            };
        }
    }

    unload(url) {
        const script = this.loadedScripts.get(url);

        if (!script) return false;

        script.remove();
        this.loadedScripts.delete(url);

        return true;
    }

    clear() {
        for (const script of this.loadedScripts.values()) {
            script.remove();
        }

        this.loadedScripts.clear();
    }
}

window.URLLoader = URLLoader;

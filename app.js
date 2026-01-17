document.addEventListener("DOMContentLoaded", () =>
{
    const dropZone = document.getElementById("drop-zone");
    const fileInput = document.getElementById("file-input");
    const errorMessage = document.getElementById("error-message");
    const contentArea = document.getElementById("content-area");
    const uploadSection = document.getElementById("upload-section");

    // Drag and Drop Handlers

    dropZone.addEventListener("dragover", (e) =>
    {
        e.preventDefault();
        dropZone.classList.add("drag-over");
    });

    dropZone.addEventListener("dragleave", () =>
    {
        dropZone.classList.remove("drag-over");
    });

    dropZone.addEventListener("drop", (e) =>
    {
        e.preventDefault();
        dropZone.classList.remove("drag-over");
        const files = e.dataTransfer.files;

        if (files.length > 0)
        {
            handleFile(files[0]);
        }
    });

    fileInput.addEventListener("change", (e) =>
    {

        if (e.target.files.length > 0)
        {
            handleFile(e.target.files[0]);
        }
    });

    async function handleFile(file)
    {
        hideError();

        try
        {
            const zip = await JSZip.loadAsync(file);

            const mimetypeFile = zip.file("mimetype");

            if (!mimetypeFile)
            {
                throw new Error("Invalid EGF file: 'mimetype' file missing.");
            }

            const mimetypeContent = await mimetypeFile.async("string");

            if (mimetypeContent.trim() !== "application/egf+zip")
            {
                throw new Error("Invalid EGF file: Incorrect mimetype.");
            }

            const containerFile = zip.file("META-INF/container.xml");

            if (!containerFile)
            {
                throw new Error("Invalid EGF file: 'META-INF/container.xml' missing.");
            }

            const containerXml = await containerFile.async("string");
            const containerParser = new DOMParser();
            const containerDoc = containerParser.parseFromString(
                containerXml,
                "text/xml"
            );

            // Get the full-path attribute from rootfile element

            const rootfileElement = containerDoc.querySelector(
                "rootfiles > rootfile"
            );

            if (!rootfileElement)
            {
                throw new Error(
                    "Invalid EGF file: No rootfile element found in container.xml."
                );
            }

            const egfCorePath = rootfileElement.getAttribute("full-path");

            if (!egfCorePath)
            {
                throw new Error(
                    "Invalid EGF file: rootfile element missing full-path attribute."
                );
            }

            // Extract the base directory from the EGF core file path

            const egfBaseDir = egfCorePath.substring(
                0,
                egfCorePath.lastIndexOf("/") + 1
            );

            // Parse EGF core file

            const egfXmlFile = zip.file(egfCorePath);

            if (!egfXmlFile)
            {
                throw new Error(
                    `Invalid EGF file: Core file '${egfCorePath}' not found.`
                );
            }

            const xmlContent = await egfXmlFile.async("string");
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlContent, "text/xml");

            displayMetadata(xmlDoc, zip, egfBaseDir);
            displayManifest(xmlDoc);
            displaySequence(xmlDoc);

            // Display Resources

            await displayResources(xmlDoc, zip, egfBaseDir, egfCorePath);

            // Show Content

            uploadSection.style.display = "none";
            contentArea.style.display = "flex";
        }
        catch (error)
        {
            showError(error.message);
            console.error(error);
        }
    }

    async function displayMetadata(xmlDoc, zip, egfBaseDir)
    {
        const title =
            xmlDoc.querySelector("dc\\:title, title")?.textContent || "Unknown Title";
        const creator =
            xmlDoc.querySelector("dc\\:creator, creator")?.textContent ||
            "Unknown Creator";
        const date =
            xmlDoc.querySelector("dc\\:date, date")?.textContent || "";
        const language =
            xmlDoc.querySelector("dc\\:language, language")?.textContent ||
            "Unknown Language";
        const identifier =
            xmlDoc.querySelector("dc\\:identifier, identifier")?.textContent ||
            "No Identifier";
        const description =
            xmlDoc.querySelector("dc\\:description, description")?.textContent || "";
        const publisher =
            xmlDoc.querySelector("dc\\:publisher, publisher")?.textContent || "";
        const subject =
            xmlDoc.querySelector("dc\\:subject, subject")?.textContent || "";
        const rights =
            xmlDoc.querySelector("dc\\:rights, rights")?.textContent || "";
        const source =
            xmlDoc.querySelector("dc\\:source, source")?.textContent || "";
        const contributor =
            xmlDoc.querySelector("dc\\:contributor, contributor")?.textContent || "";
        const type =
            xmlDoc.querySelector("dc\\:type, type")?.textContent || "";
        const format =
            xmlDoc.querySelector("dc\\:format, format")?.textContent || "";
        const relation =
            xmlDoc.querySelector("dc\\:relation, relation")?.textContent || "";
        const coverage =
            xmlDoc.querySelector("dc\\:coverage, coverage")?.textContent || "";
        const egfVersion =
            xmlDoc.querySelector("egf")?.getAttribute("version") || "1.0";
        const modified =
            xmlDoc.querySelector('meta[property="dcterms:modified"]')?.textContent ||
            "";

        document.getElementById("game-title").textContent = title;
        document.getElementById("game-author").textContent = creator;
        document.getElementById("game-language").textContent = language;

        // Date with fallback

        const dateElement = document.getElementById("game-date");

        if (date)
        {
            dateElement.textContent = date;
            dateElement.classList.remove("monospace");
        }

        else
        {
            dateElement.textContent = "No date";
            dateElement.classList.add("monospace");
        }

        document.getElementById("game-identifier").textContent = identifier;

        // Description - always visible

        const descElement = document.getElementById("game-description");
        document.getElementById("row-description").style.display = "flex";

        if (description)
        {
            descElement.textContent = description;
            descElement.classList.remove("monospace");
        }

        else
        {
            descElement.textContent = "No description";
            descElement.classList.add("monospace");
        }

        // Optional metadata - in extra section - always show with fallbacks

        const publisherEl = document.getElementById("game-publisher");
        publisherEl.parentElement.style.display = "flex";

        if (publisher)
        {
            publisherEl.textContent = publisher;
            publisherEl.classList.remove("monospace");
        }

        else
        {
            publisherEl.textContent = "No publisher";
            publisherEl.classList.add("monospace");
        }

        const subjectEl = document.getElementById("game-subject");
        subjectEl.parentElement.style.display = "flex";

        if (subject)
        {
            subjectEl.textContent = subject;
            subjectEl.classList.remove("monospace");
        }

        else
        {
            subjectEl.textContent = "No subject";
            subjectEl.classList.add("monospace");
        }

        const rightsEl = document.getElementById("game-rights");
        rightsEl.parentElement.style.display = "flex";

        if (rights)
        {
            rightsEl.textContent = rights;
            rightsEl.classList.remove("monospace");
        }

        else
        {
            rightsEl.textContent = "No rights";
            rightsEl.classList.add("monospace");
        }

        const sourceEl = document.getElementById("game-source");
        sourceEl.parentElement.style.display = "flex";

        if (source)
        {
            sourceEl.textContent = source;
            sourceEl.classList.remove("monospace");
        }

        else
        {
            sourceEl.textContent = "No source";
            sourceEl.classList.add("monospace");
        }

        const contributorEl = document.getElementById("game-contributor");
        contributorEl.parentElement.style.display = "flex";

        if (contributor)
        {
            contributorEl.textContent = contributor;
            contributorEl.classList.remove("monospace");
        }

        else
        {
            contributorEl.textContent = "No contributor";
            contributorEl.classList.add("monospace");
        }

        const typeEl = document.getElementById("game-type");
        typeEl.parentElement.style.display = "flex";

        if (type)
        {
            typeEl.textContent = type;
            typeEl.classList.remove("monospace");
        }

        else
        {
            typeEl.textContent = "No type";
            typeEl.classList.add("monospace");
        }

        const formatEl = document.getElementById("game-format");
        formatEl.parentElement.style.display = "flex";

        if (format)
        {
            formatEl.textContent = format;
            formatEl.classList.remove("monospace");
        }

        else
        {
            formatEl.textContent = "No format";
            formatEl.classList.add("monospace");
        }

        const relationEl = document.getElementById("game-relation");
        relationEl.parentElement.style.display = "flex";

        if (relation)
        {
            relationEl.textContent = relation;
            relationEl.classList.remove("monospace");
        }

        else
        {
            relationEl.textContent = "No relation";
            relationEl.classList.add("monospace");
        }

        const coverageEl = document.getElementById("game-coverage");
        coverageEl.parentElement.style.display = "flex";

        if (coverage)
        {
            coverageEl.textContent = coverage;
            coverageEl.classList.remove("monospace");
        }

        else
        {
            coverageEl.textContent = "No coverage";
            coverageEl.classList.add("monospace");
        }

        const modifiedEl = document.getElementById("game-modified");

        if (modified)
        {
            modifiedEl.textContent = new Date(modified).toLocaleString();
            modifiedEl.parentElement.style.display = "flex";
            modifiedEl.classList.remove("monospace");
        }

        else
        {
            modifiedEl.textContent = "No modification date";
            modifiedEl.parentElement.style.display = "flex";
            modifiedEl.classList.add("monospace");
        }

        document.getElementById("game-version").textContent = egfVersion;

        // Toggle Button Logic

        const toggleBtn = document.getElementById("toggle-metadata-btn");
        const extraMetadata = document.getElementById("extra-metadata");

        toggleBtn.onclick = () =>
        {
            if (extraMetadata.style.display === "none")
            {
                extraMetadata.style.display = "block";
                toggleBtn.textContent = "Show Less";
            }

            else
            {
                extraMetadata.style.display = "none";
                toggleBtn.textContent = "Show More";
            }
        };

        // Cover Image
        // Try to find cover image in resources or manifest
        // Looking for item with role 'egf_cover'

        const coverItem = xmlDoc.querySelector('item[role="egf_cover"]');
        const coverImg = document.getElementById("cover-image");
        const noCover = document.getElementById("no-cover");

        if (coverItem)
        {
            const href = coverItem.getAttribute("href");

            if (href)
            {
                const fullPath = egfBaseDir + href;
                const imgFile = zip.file(fullPath);

                if (imgFile)
                {
                    const blob = await imgFile.async("blob");
                    const url = URL.createObjectURL(blob);
                    coverImg.src = url;
                    coverImg.style.display = "block";
                    noCover.style.display = "none";
                    return;
                }
            }
        }

        coverImg.style.display = "none";
        noCover.style.display = "flex";
    }

    function displayManifest(xmlDoc)
    {
        const manifestList = document.getElementById("manifest-list");
        const manifestCount = document.getElementById("manifest-count");

        const items = Array.from(xmlDoc.querySelectorAll("manifest > item"));
        manifestCount.textContent = `${items.length} item${
      items.length !== 1 ? "s" : ""
    }`;

        if (items.length === 0)
        {
            manifestList.innerHTML =
                '<div style="color: var(--text-muted); text-align: center; padding: 2rem;">No manifest items found.</div>';

            return;
        }

        manifestList.innerHTML = "";
        items.forEach((item, index) =>
        {
            const id = item.getAttribute("id") || "No ID";
            const role = item.getAttribute("role") || "No Role";
            const href = item.getAttribute("href") || "";
            const mediaType = item.getAttribute("media-type") || "";
            const value = item.getAttribute("value") || "";

            const itemDiv = document.createElement("div");
            itemDiv.className = "manifest-item";
            itemDiv.innerHTML = `
                <div class="manifest-item-header">
                    <span class="manifest-item-number">#${index + 1}</span>
                    <span class="manifest-item-id">${id}</span>
                    <span class="manifest-item-role">${role}</span>
                </div>
                <div class="manifest-item-details">
                    ${
                      href
                        ? `<div class="manifest-detail"><span class="detail-label">href:</span> <span class="detail-value">${href}</span></div>`
                        : ""
                    }
                    ${
                      mediaType
                        ? `<div class="manifest-detail"><span class="detail-label">media-type:</span> <span class="detail-value">${mediaType}</span></div>`
                        : ""
                    }
                    ${
                      value
                        ? `<div class="manifest-detail"><span class="detail-label">value:</span> <span class="detail-value">${value}</span></div>`
                        : ""
                    }
                </div>
            `;
            manifestList.appendChild(itemDiv);
        });
    }

    function displaySequence(xmlDoc)
    {
        const sequenceList = document.getElementById("sequence-list");
        const sequenceCount = document.getElementById("sequence-count");

        const scenes = Array.from(xmlDoc.querySelectorAll("sequence > scene"));
        sequenceCount.textContent = `${scenes.length} scene${
      scenes.length !== 1 ? "s" : ""
    }`;

        if (scenes.length === 0)
        {
            sequenceList.innerHTML =
                '<div style="color: var(--text-muted); text-align: center; padding: 2rem;">No scenes in sequence.</div>';

            return;
        }

        sequenceList.innerHTML = "";
        scenes.forEach((scene, index) =>
        {
            const ref = scene.getAttribute("ref") || "No Reference";

            // Try to find the manifest item to get its role

            const manifestItem = xmlDoc.querySelector(`manifest > item[id="${ref}"]`);
            const role = manifestItem?.getAttribute("role") || "Unknown Role";

            const sceneDiv = document.createElement("div");
            sceneDiv.className = "sequence-item";
            sceneDiv.innerHTML = `
                <div class="sequence-number">${index + 1}</div>
                <div class="sequence-info">
                    <div class="sequence-id">${ref}</div>
                    <div class="sequence-role">${role}</div>
                </div>
            `;
            sequenceList.appendChild(sceneDiv);
        });
    }

    async function displayResources(xmlDoc, zip, egfBaseDir, egfCorePath)
    {
        const resourcesList = document.getElementById("resources-list");
        const resourcesCount = document.getElementById("resources-count");
        resourcesList.innerHTML = "";

        const resourcesToDisplay = [];

        // To avoid duplicates: we keep track of the files already added

        const seen = new Set();

        // To avoid duplicates: we keep track of files that have already been added

        function getKeyForItem(item)
        {
            const role = item.getAttribute("role") || "";
            const href = item.getAttribute("href") || "";

            if (!href)
            {
                return "";
            }

            if (role === "EGF Core File")
            {
                return `PATH:${href}`;
            }

            return `PATH:${egfBaseDir}${href}`;
        }

        function pushUnique(item)
        {
            const key = getKeyForItem(item);

            if (!key)
            {
                return false;
            }

            if (seen.has(key))
            {
                return false;
            }

            seen.add(key);
            resourcesToDisplay.push(item);

            return true;
        }

        pushUnique(
        {
            getAttribute: (attr) =>
            {

                if (attr === "id")
                {
                    return "egf.xml";
                }

                if (attr === "role")
                {
                    return "EGF Core File";
                }

                if (attr === "href")
                {
                    return egfCorePath;
                }

                if (attr === "media-type")
                {
                    return "application/xml";
                }

                return null;
            },
        });

        const manifestItems = Array.from(xmlDoc.querySelectorAll("manifest > item"));

        async function parseXmlResources(xmlPath, basePath)
        {
            const xmlFile = zip.file(basePath + xmlPath);

            if (!xmlFile)
            {
                return [];
            }

            try
            {
                const xmlContent = await xmlFile.async("string");
                const parser = new DOMParser();
                const doc = parser.parseFromString(xmlContent, "text/xml");

                return Array.from(doc.querySelectorAll("item[role][href]"));
            }

            catch (error)
            {
                console.error(`Error parsing XML file ${xmlPath}:`, error);

                return [];
            }
        }

        for (const item of manifestItems)
        {
            const role = item.getAttribute("role");
            const href = item.getAttribute("href");

            if (!role || !href)
            {
                continue;
            }

            pushUnique(item);

            if (href.toLowerCase().endsWith(".xml"))
            {
                const nestedResources = await parseXmlResources(href, egfBaseDir);
                for (const nestedItem of nestedResources)
                {
                    const nestedRole = nestedItem.getAttribute("role");
                    const nestedHref = nestedItem.getAttribute("href");

                    if (!nestedRole || !nestedHref)
                    {
                        continue;
                    }

                    pushUnique(nestedItem);
                }
            }
        }

        resourcesCount.textContent = `${resourcesToDisplay.length} resource${
    resourcesToDisplay.length !== 1 ? "s" : ""
  }`;

        if (resourcesToDisplay.length === 0)
        {
            resourcesList.innerHTML =
                '<div style="color: var(--text-muted); text-align: center;">No resources found.</div>';
            return;
        }

        for (const item of resourcesToDisplay)
        {
            const id = item.getAttribute("id") || "unknown";
            const role = item.getAttribute("role") || "unknown";
            const href = item.getAttribute("href") || "";
            const mediaType = item.getAttribute("media-type") || "";

            const resourceRow = document.createElement("div");
            resourceRow.className = "resource-item";

            let hrefDisplay = "-";
            let previewHtml = "";

            if (href)
            {
                let fullPath;

                if (role === "EGF Core File")
                {
                    fullPath = href;
                }

                else
                {
                    fullPath = egfBaseDir + href;
                }

                const file = zip.file(fullPath);

                if (file)
                {
                    const lowerHref = (href || "").toLowerCase();
                    const mt = (mediaType || "").toLowerCase();

                    const isText =
                        lowerHref.endsWith(".txt") ||
                        lowerHref.endsWith(".xml") ||
                        mt.startsWith("text/") ||
                        mt === "application/xml";

                    let url;

                    if (isText)
                    {
                        const ab = await file.async("arraybuffer");
                        const u8 = new Uint8Array(ab);
                        const text = new TextDecoder("utf-8",
                        {
                            fatal: false
                        }).decode(u8);

                        const blob = new Blob([text],
                        {
                            type: `${mt || "text/plain"};charset=utf-8`,
                        });

                        url = URL.createObjectURL(blob);
                    }

                    else
                    {
                        const blob = await file.async("blob");
                        url = URL.createObjectURL(blob);
                    }

                    hrefDisplay = `<a href="${url}" target="_blank" class="resource-link">${href}</a>`;

                    const isImage =
                        mt.startsWith("image/") ||
                        lowerHref.endsWith(".png") ||
                        lowerHref.endsWith(".jpg") ||
                        lowerHref.endsWith(".jpeg") ||
                        lowerHref.endsWith(".gif") ||
                        lowerHref.endsWith(".webp");

                    const isAudio =
                        mt.startsWith("audio/") ||
                        lowerHref.endsWith(".mp3") ||
                        lowerHref.endsWith(".wav") ||
                        lowerHref.endsWith(".ogg") ||
                        lowerHref.endsWith(".m4a");

                    const isVideo =
                        mt.startsWith("video/") ||
                        lowerHref.endsWith(".mp4") ||
                        lowerHref.endsWith(".webm");

                    if (isImage)
                    {
                        previewHtml = `<div class="resource-preview"><img src="${url}" alt="${id}"></div>`;
                    }

                    else if (isAudio)
                    {
                        previewHtml = `<div class="resource-preview"><audio controls src="${url}"></audio></div>`;
                    }

                    else if (isVideo)
                    {
                        previewHtml = `<div class="resource-preview"><video controls src="${url}"></video></div>`;
                    }
                }

                else
                {
                    hrefDisplay = `<span style="color: var(--text-muted);">${href} (not found)</span>`;
                }
            }

            resourceRow.innerHTML = `
      <div class="resource-info">
        <div class="resource-header">
          <div class="resource-id">${id}</div>
          <div class="resource-role">${role}</div>
        </div>
        <div class="resource-href">${hrefDisplay}</div>
        ${previewHtml}
      </div>
    `;

            resourcesList.appendChild(resourceRow);
        }
    }

    function showError(msg)
    {
        errorMessage.textContent = msg;
        errorMessage.style.display = "block";
    }

    function hideError()
    {
        errorMessage.style.display = "none";
    }
});
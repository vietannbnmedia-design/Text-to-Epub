/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from "jszip";
import { Chapter, EbookMetadata, EbookStyles, FONT_FAMILY_MAP, FONT_SIZE_MAP, LINE_HEIGHT_MAP, MARGIN_MAP } from "./types";

// Helper to escape HTML characters for valid XML/XHTML documents
export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Helper to convert plain text paragraphs into XHTML paragraphs
export function textToXhtmlParagraphs(text: string): string {
  if (!text) return "";
  return text
    .split(/\r?\n/)
    .map(p => p.trim())
    .filter(p => p.length > 0)
    .map(p => `<p>${escapeXml(p)}</p>`)
    .join("\n");
}

/**
 * Generate an elegant minimalist ebook cover art using canvas
 */
export function generateCoverCanvas(title: string, author: string, genre: string): Promise<Blob> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      resolve(new Blob());
      return;
    }

    // List of premium, elegant color palettes
    const palettes = [
      { bg: "#1e293b", text: "#f8fafc", accent: "#38bdf8", border: "#334155" }, // Slate Navy
      { bg: "#1c1917", text: "#fafaf9", accent: "#f59e0b", border: "#2e2a24" }, // Onyx Gold
      { bg: "#14532d", text: "#f0fdf4", accent: "#4ade80", border: "#166534" }, // Emerald
      { bg: "#581c87", text: "#faf5ff", accent: "#c084fc", border: "#6b21a8" }, // Amethyst
      { bg: "#7c2d12", text: "#fff7ed", accent: "#fb923c", border: "#9a3412" }, // Terracotta
      { bg: "#fdfbf7", text: "#1c1917", accent: "#78350f", border: "#f5f5f4" }, // Warm Cream (Light)
    ];

    // Select palette deterministically based on title length
    const paletteIndex = title.length % palettes.length;
    const palette = palettes[paletteIndex];

    // 1. Draw Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 600, 900);

    // 2. Draw Decorative Border
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 540, 840);
    
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, 520, 820);

    // 3. Draw Genre Accent Badge at Top
    if (genre) {
      ctx.fillStyle = palette.accent;
      ctx.font = "italic 600 16px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(genre.toUpperCase(), 300, 100);

      // Accent lines next to genre
      const textWidth = ctx.measureText(genre.toUpperCase()).width;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(300 - textWidth / 2 - 40, 94);
      ctx.lineTo(300 - textWidth / 2 - 10, 94);
      ctx.moveTo(300 + textWidth / 2 + 10, 94);
      ctx.lineTo(300 + textWidth / 2 + 40, 94);
      ctx.stroke();
    }

    // 4. Draw Title (with word-wrapping)
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Choose appropriate font size based on title length
    let fontSize = 42;
    if (title.length > 30) fontSize = 34;
    if (title.length > 50) fontSize = 28;
    
    ctx.font = `600 ${fontSize}px Georgia, serif`;
    
    const words = title.split(" ");
    let line = "";
    const lines: string[] = [];
    const maxWidth = 460;
    const lineHeight = fontSize * 1.3;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + " ";
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        lines.push(line.trim());
        line = words[n] + " ";
      } else {
        line = testLine;
      }
    }
    lines.push(line.trim());

    // Render multi-line title vertically centered in upper-middle
    const startY = 400 - (lines.length - 1) * (lineHeight / 2);
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], 300, startY + i * lineHeight);
    }

    // 5. Draw Separator Line
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 560);
    ctx.lineTo(380, 560);
    ctx.stroke();

    // 6. Draw Author
    ctx.fillStyle = palette.accent;
    ctx.font = "italic 500 24px Georgia, serif";
    ctx.fillText(author || "Khuyết danh", 300, 620);

    // 7. Draw Tiny App Signature
    ctx.fillStyle = palette.border === "#f5f5f4" ? "#a8a29e" : "#475569";
    ctx.font = "11px monospace";
    ctx.fillText("PUBLISHED VIA TEXT2EPUB", 300, 830);

    canvas.toBlob((blob) => {
      resolve(blob || new Blob());
    }, "image/jpeg", 0.9);
  });
}

/**
 * Builds the complete EPUB zip file as a Blob
 */
export async function buildEbook(
  metadata: EbookMetadata,
  chapters: Chapter[],
  styles: EbookStyles
): Promise<Blob> {
  const zip = new JSZip();

  // 1. mimetype: MUST be the first file and MUST be uncompressed
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });

  // 2. META-INF/container.xml
  const containerXml = `<?xml version="1.0" encoding="UTF-8" ?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  zip.file("META-INF/container.xml", containerXml);

  // 3. OEBPS/Styles/style.css
  const cssStyles = `
/* Custom layout and typography for Kindle */
@page {
  margin: 0.5cm;
}

body {
  font-family: ${FONT_FAMILY_MAP[styles.fontFamily]};
  font-size: ${FONT_SIZE_MAP[styles.fontSize]};
  line-height: ${LINE_HEIGHT_MAP[styles.lineHeight]};
  margin: ${MARGIN_MAP[styles.marginSize]};
  padding: 0;
  text-align: ${styles.textAlign};
}

h1, h2, h3, h4, h5, h6 {
  font-family: ${FONT_FAMILY_MAP[styles.fontFamily]};
  text-align: center;
  font-weight: bold;
  margin-top: 1.5em;
  margin-bottom: 0.8em;
  line-height: 1.25;
  page-break-after: avoid;
}

h1 { font-size: 1.6em; border-bottom: 1px solid rgba(0,0,0,0.1); padding-bottom: 0.3em; }
h2 { font-size: 1.4em; }
h3 { font-size: 1.2em; }

p {
  margin-top: 0;
  margin-bottom: ${styles.paragraphSpacing === "none" ? "0" : styles.paragraphSpacing === "small" ? "0.4em" : "0.8em"};
  text-indent: ${styles.paragraphIndent ? "1.5em" : "0"};
  text-align: ${styles.textAlign};
}

/* First paragraph of a section should have no indent if using printed style */
p:first-of-type {
  text-indent: 0;
}

.cover-page {
  text-align: center;
  margin: 10% 5%;
}

.cover-title {
  font-size: 2.2em;
  font-weight: bold;
  margin-top: 1em;
  margin-bottom: 0.2em;
}

.cover-author {
  font-size: 1.4em;
  font-style: italic;
  margin-bottom: 2em;
}

.cover-img {
  max-width: 100%;
  height: auto;
  max-height: 60vh;
  margin: 0 auto;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.nav-list {
  list-style-type: none;
  padding-left: 0;
}

.nav-list li {
  margin-bottom: 0.6em;
  border-bottom: 1px dashed rgba(0,0,0,0.05);
  padding-bottom: 0.4em;
}

.nav-list a {
  text-decoration: none;
  color: inherit;
}
`;
  zip.file("OEBPS/Styles/style.css", cssStyles);

  // 4. Generate & Append Cover Image
  let coverBlob: Blob;
  if (metadata.coverImage) {
    // If user provided a cover image, convert it to a Blob
    const response = await fetch(metadata.coverImage);
    coverBlob = await response.blob();
  } else {
    // Generate beautiful canvas cover
    coverBlob = await generateCoverCanvas(metadata.title, metadata.author, metadata.genre);
  }
  zip.file("OEBPS/Images/cover.jpg", coverBlob);

  // 5. OEBPS/Text/cover.xhtml (Cover HTML page)
  const coverHtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>Trang bìa</title>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="../Styles/style.css" type="text/css" />
</head>
<body>
  <div class="cover-page">
    <img src="../Images/cover.jpg" alt="Bìa sách" class="cover-img" />
    <h1 class="cover-title">${escapeXml(metadata.title)}</h1>
    <p class="cover-author">${escapeXml(metadata.author || "Khuyết danh")}</p>
  </div>
</body>
</html>`;
  zip.file("OEBPS/Text/cover.xhtml", coverHtml);

  // 6. OEBPS/Text/chapter_X.xhtml (Chapter HTML files)
  chapters.forEach((chapter, index) => {
    const chapterHtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>${escapeXml(chapter.title)}</title>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="../Styles/style.css" type="text/css" />
</head>
<body>
  <section class="chapter-container">
    <h2>${escapeXml(chapter.title)}</h2>
    ${textToXhtmlParagraphs(chapter.content)}
  </section>
</body>
</html>`;
    zip.file(`OEBPS/Text/chapter_${index + 1}.xhtml`, chapterHtml);
  });

  // 7. OEBPS/nav.xhtml (EPUB 3 Table of Contents)
  const navHtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head>
  <title>Mục lục</title>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="Styles/style.css" type="text/css" />
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>MỤC LỤC</h1>
    <ol class="nav-list">
      <li><a href="Text/cover.xhtml">Trang bìa</a></li>
      ${chapters
        .map((ch, i) => `<li><a href="Text/chapter_${i + 1}.xhtml">${escapeXml(ch.title)}</a></li>`)
        .join("\n      ")}
    </ol>
  </nav>
</body>
</html>`;
  zip.file("OEBPS/nav.xhtml", navHtml);

  // 8. OEBPS/toc.ncx (EPUB 2 Navigation for Kindle sidebar drawer navigation)
  const ncxHtml = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:${metadata.uuid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>${escapeXml(metadata.title)}</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-cover" playOrder="1">
      <navLabel><text>Trang bìa</text></navLabel>
      <content src="Text/cover.xhtml"/>
    </navPoint>
    <navPoint id="navpoint-nav" playOrder="2">
      <navLabel><text>Mục lục</text></navLabel>
      <content src="nav.xhtml"/>
    </navPoint>
    ${chapters
      .map(
        (ch, i) => `
    <navPoint id="navpoint-chapter-${i + 1}" playOrder="${i + 3}">
      <navLabel><text>${escapeXml(ch.title)}</text></navLabel>
      <content src="Text/chapter_${i + 1}.xhtml"/>
    </navPoint>`
      )
      .join("")}
  </navMap>
</ncx>`;
  zip.file("OEBPS/toc.ncx", ncxHtml);

  // 9. OEBPS/content.opf (Manifest and Spine package control file)
  const opfHtml = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${metadata.uuid}</dc:identifier>
    <dc:title>${escapeXml(metadata.title)}</dc:title>
    <dc:creator id="creator">${escapeXml(metadata.author || "Khuyết danh")}</dc:creator>
    <dc:language>${escapeXml(metadata.language || "vi")}</dc:language>
    <dc:description>${escapeXml(metadata.description || "")}</dc:description>
    <dc:publisher>${escapeXml(metadata.publisher || "Text to EPUB Converter")}</dc:publisher>
    <meta property="dcterms:modified">${new Date().toISOString().split(".")[0] + "Z"}</meta>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml" />
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />
    <item id="style" href="Styles/style.css" media-type="text/css" />
    <item id="cover-image" href="Images/cover.jpg" media-type="image/jpeg" properties="cover-image" />
    <item id="cover" href="Text/cover.xhtml" media-type="application/xhtml+xml" />
    ${chapters
      .map((_, i) => `<item id="chapter_${i + 1}" href="Text/chapter_${i + 1}.xhtml" media-type="application/xhtml+xml" />`)
      .join("\n    ")}
  </manifest>
  <spine toc="ncx">
    <itemref idref="cover" />
    <itemref idref="nav" />
    ${chapters.map((_, i) => `<itemref idref="chapter_${i + 1}" />`).join("\n    ")}
  </spine>
</package>`;
  zip.file("OEBPS/content.opf", opfHtml);

  // Generate ZIP file as a Blob
  return await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" });
}

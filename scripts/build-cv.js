const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const inputPath = path.join(root, "cv.md");
const outputPath = path.join(root, "solomon_wheeler_cv.html");

const markdown = fs.readFileSync(inputPath, "utf8").replace(/\r\n/g, "\n");

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMarkdown(value) {
  let text = escapeHtml(value);
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g, "<em>$1</em>");
  return text;
}

function attrsFromDirective(line) {
  const attrs = {};
  const match = line.match(/^<!--\s*cv:([a-z-]+)(.*?)\s*-->$/);
  if (!match) return null;
  attrs.kind = match[1];
  const attrText = match[2];
  for (const attr of attrText.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
    attrs[attr[1]] = attr[2];
  }
  return attrs;
}

function splitBlocks(lines) {
  const blocks = [];
  let current = [];

  for (const line of lines) {
    if (line.trim() === "") {
      if (current.length) {
        blocks.push(current);
        current = [];
      }
    } else {
      current.push(line);
    }
  }

  if (current.length) blocks.push(current);
  return blocks;
}

function splitHeadingEntries(lines) {
  const entries = [];
  let current = [];

  for (const line of lines) {
    if (line.startsWith("### ") && current.length) {
      entries.push(current);
      current = [];
    }
    current.push(line);
  }

  if (current.length) entries.push(current);
  return entries;
}

function splitTitleDate(heading) {
  const parts = heading.split("|").map((part) => part.trim());
  return {
    title: parts[0] || "",
    date: parts[1] || "",
  };
}

function sectionShell(title, body, extraClass = "") {
  const classes = ["section", extraClass].filter(Boolean).join(" ");
  return `
        <div class="${classes}">
          <div class="section-label">${escapeHtml(title)}</div>
${body}
        </div>`;
}

function renderHeader(lines) {
  const name = lines.find((line) => line.startsWith("# "))?.replace(/^# /, "").trim() || "";
  const titleIndex = lines.findIndex((line) => line.startsWith("# "));
  const titleLine = lines.slice(titleIndex + 1).find((line) => line.trim() && !line.startsWith("Contact:")) || "";
  const contactStart = lines.findIndex((line) => line.trim() === "Contact:");
  const contacts = contactStart === -1
    ? []
    : lines.slice(contactStart + 1).filter((line) => line.startsWith("- ")).map((line) => line.slice(2).trim());

  return `
      <div class="header">
        <div>
          <div class="name">${escapeHtml(name)}</div>
          <div class="title-line">${escapeHtml(titleLine)}</div>
        </div>
        <div class="contact-grid">
${contacts.map((contact) => `          ${renderContact(contact)}`).join("\n")}
        </div>
      </div>`;
}

function renderContact(contact) {
  const match = contact.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (!match) return `<span>${escapeHtml(contact)}</span>`;
  return `<a href="${escapeHtml(match[2])}">${escapeHtml(match[1])}</a>`;
}

function renderSummary(lines) {
  const text = lines.join(" ").trim();
  return `        <p class="summary">${inlineMarkdown(text)}</p>`;
}

function renderExperience(section) {
  const entries = splitHeadingEntries(section.lines).map((block) => {
    block = block.filter((line) => line.trim() !== "");
    const heading = block[0].replace(/^###\s+/, "").trim();
    const { title, date } = splitTitleDate(heading);
    const role = block[1] || "";
    const bullets = block.slice(2).filter((line) => line.startsWith("- ")).map((line) => line.slice(2));

    return `
          <div class="entry">
            <div class="entry-main">
              <div class="entry-org">${inlineMarkdown(title)}</div>
              <div class="entry-role">${inlineMarkdown(role)}</div>
              <ul>
${bullets.map((bullet) => `                <li>${inlineMarkdown(bullet)}</li>`).join("\n")}
              </ul>
            </div>
            <div class="entry-date">${escapeHtml(date)}</div>
          </div>`;
  }).join("\n");

  return sectionShell(section.title, entries);
}

function renderEducation(section) {
  const entries = splitHeadingEntries(section.lines).map((block) => {
    block = block.filter((line) => line.trim() !== "");
    const heading = block[0].replace(/^###\s+/, "").trim();
    const { title, date } = splitTitleDate(heading);
    const degree = block[1] || "";
    const badgesLine = block.find((line) => line.startsWith("Badges:"));
    const badges = badgesLine ? badgesLine.replace(/^Badges:\s*/, "").split(",").map((badge) => badge.trim()) : [];
    const details = block.slice(2).filter((line) => !line.startsWith("Badges:"));

    return `
          <div class="edu-entry">
            <div>
              <div class="edu-school">
                ${inlineMarkdown(title)}
                ${badges.map((badge, index) => `<span class="badge${index === 1 ? " badge-green" : ""}">${escapeHtml(badge)}</span>`).join("\n                ")}
              </div>
              <div class="edu-degree">${inlineMarkdown(degree)}</div>
${details.map((detail) => `              <div class="edu-detail">${inlineMarkdown(detail)}</div>`).join("\n")}
            </div>
            <div class="entry-date">${escapeHtml(date)}</div>
          </div>`;
  }).join("\n");

  return sectionShell(section.title, entries);
}

function renderSkills(section) {
  const groups = splitHeadingEntries(section.lines).map((block) => {
    block = block.filter((line) => line.trim() !== "");
    const title = block[0].replace(/^###\s+/, "").trim();
    const skillLine = block.find((line) => !line.startsWith("### ") && !line.startsWith("Note:")) || "";
    const note = block.find((line) => line.startsWith("Note:"))?.replace(/^Note:\s*/, "");
    const skills = skillLine.split(",").map((skill) => skill.trim()).filter(Boolean);

    return `
            <div>
              <div class="skill-group-title">${escapeHtml(title)}</div>
              <div class="skill-tags">
${skills.map((skill) => `                <span class="skill-tag">${inlineMarkdown(skill)}</span>`).join("\n")}
              </div>
              ${note ? `<div class="skill-note">${inlineMarkdown(note)}</div>` : ""}
            </div>`;
  }).join("\n");

  return sectionShell(section.title, `
          <div class="skills-grid">
${groups}
          </div>`);
}

function renderProjects(section) {
  const columnsClass = section.columns === "2" ? "two-col" : "project-list";
  const entries = splitHeadingEntries(section.lines).map((block) => {
    block = block.filter((line) => line.trim() !== "");
    const heading = block[0].replace(/^###\s+/, "").trim();
    const body = block.slice(1).join(" ").trim();
    return `
            <div>
              <div class="entry-role project-title">${inlineMarkdown(heading)} ↗</div>
              <p class="project-copy">${inlineMarkdown(body)}</p>
            </div>`;
  }).join("\n");

  return sectionShell(section.title, `
          <div class="${columnsClass}">
${entries}
          </div>`);
}

function renderText(section) {
  const paragraphs = splitBlocks(section.lines).map((block) => {
    return `          <p class="text-copy">${inlineMarkdown(block.join(" "))}</p>`;
  }).join("\n");

  return sectionShell(section.title, paragraphs);
}

function renderHtml(section) {
  return sectionShell(section.title, section.lines.join("\n"), "custom-section");
}

function parseDocument(markdownText) {
  const lines = markdownText.split("\n");
  const firstDirective = lines.findIndex((line) => attrsFromDirective(line));
  const headerLines = firstDirective === -1 ? lines : lines.slice(0, firstDirective);
  const sections = [];
  let current = null;

  for (const line of lines.slice(firstDirective)) {
    const directive = attrsFromDirective(line);
    if (directive) {
      if (current) sections.push(current);
      current = {
        kind: directive.kind,
        type: directive.type || directive.kind,
        title: directive.title || "",
        columns: directive.columns,
        lines: [],
      };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) sections.push(current);

  return { headerLines, sections };
}

function renderSection(section) {
  const trimmedLines = [...section.lines];
  while (trimmedLines.length && trimmedLines[0].trim() === "") trimmedLines.shift();
  while (trimmedLines.length && trimmedLines[trimmedLines.length - 1].trim() === "") trimmedLines.pop();

  const cleaned = {
    ...section,
    lines: trimmedLines,
  };

  if (cleaned.kind === "summary") return renderSummary(cleaned.lines.filter((line) => line.trim() !== ""));
  if (cleaned.type === "experience") return renderExperience(cleaned);
  if (cleaned.type === "education") return renderEducation(cleaned);
  if (cleaned.type === "skills") return renderSkills(cleaned);
  if (cleaned.type === "projects") return renderProjects(cleaned);
  if (cleaned.type === "html") return renderHtml(section);
  return renderText(cleaned);
}

function renderPage(doc) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Solomon Wheeler — CV</title>
    <link
      href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600&family=DM+Sans:wght@300;400;500&display=swap"
      rel="stylesheet"
    />
    <style>
      :root {
        --ink: #1a1a1a;
        --mid: #4a4a4a;
        --light: #888;
        --rule: #dde3ed;
        --accent: #1a3a5c;
        --accent2: #2563a8;
        --accent-light: #e8eef7;
        --bg: #f5f7fa;
        --white: #ffffff;
      }

      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }

      body {
        font-family: "DM Sans", sans-serif;
        font-weight: 300;
        background: var(--bg);
        color: var(--ink);
        min-height: 100vh;
        padding: 40px 20px;
      }

      .page {
        max-width: 820px;
        margin: 0 auto;
        background: var(--white);
        box-shadow: 0 4px 48px rgba(26, 58, 92, 0.12);
        overflow: hidden;
      }

      .header {
        background: var(--accent);
        padding: 28px 48px 24px;
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: end;
        gap: 32px;
      }

      .name {
        font-family: "Playfair Display", serif;
        font-size: 34px;
        font-weight: 600;
        letter-spacing: -0.5px;
        line-height: 1;
        color: #ffffff;
      }

      .title-line {
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 3px;
        text-transform: uppercase;
        color: rgba(255, 255, 255, 0.6);
        margin-top: 8px;
      }

      .contact-grid {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 3px;
      }

      .contact-grid a,
      .contact-grid span {
        font-size: 11px;
        color: rgba(255, 255, 255, 0.75);
        text-decoration: none;
        font-weight: 400;
      }

      .contact-grid a:hover {
        color: #ffffff;
      }

      .body {
        padding: 28px 48px 40px;
      }

      .summary {
        font-size: 12.5px;
        line-height: 1.7;
        color: var(--mid);
        margin-bottom: 24px;
        font-weight: 400;
        border-left: 3px solid var(--accent2);
        padding-left: 14px;
      }

      .section {
        margin-bottom: 22px;
      }

      .section-label {
        font-size: 9.5px;
        font-weight: 500;
        letter-spacing: 3px;
        text-transform: uppercase;
        color: var(--white);
        background: var(--accent2);
        display: inline-block;
        padding: 2px 9px;
        margin-bottom: 14px;
        border-radius: 2px;
      }

      .entry,
      .edu-entry {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }

      .entry {
        margin-bottom: 18px;
      }

      .entry:last-child,
      .edu-entry:last-child {
        margin-bottom: 0;
      }

      .entry-org,
      .edu-school {
        font-family: "Playfair Display", serif;
        font-weight: 600;
        color: var(--ink);
      }

      .entry-org {
        font-size: 14px;
      }

      .edu-school {
        font-size: 13px;
      }

      .entry-role {
        font-size: 10.5px;
        font-weight: 500;
        color: var(--accent2);
        margin-top: 1px;
        margin-bottom: 6px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .entry-role a {
        color: var(--accent2);
        text-decoration: none;
      }

      .entry-date {
        font-size: 10.5px;
        color: var(--light);
        font-weight: 400;
        white-space: nowrap;
        text-align: right;
        padding-top: 2px;
      }

      .entry ul {
        list-style: none;
        padding: 0;
      }

      .entry ul li {
        font-size: 12px;
        line-height: 1.55;
        color: var(--mid);
        padding-left: 14px;
        position: relative;
        margin-bottom: 4px;
      }

      .entry ul li::before {
        content: "—";
        position: absolute;
        left: 0;
        color: #b0c0d8;
        font-weight: 400;
      }

      .edu-entry {
        margin-bottom: 12px;
      }

      .edu-degree {
        font-size: 12px;
        color: var(--mid);
        margin-top: 2px;
      }

      .edu-detail {
        font-size: 11px;
        color: var(--light);
        margin-top: 4px;
        line-height: 1.5;
      }

      .badge {
        display: inline-block;
        background: var(--accent2);
        color: white;
        font-size: 9.5px;
        font-weight: 500;
        letter-spacing: 0.3px;
        padding: 2px 7px;
        border-radius: 2px;
        margin-left: 7px;
        vertical-align: middle;
      }

      .badge-green {
        background: #2e6b3e;
      }

      .skills-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr;
        gap: 20px;
      }

      .skill-group-title {
        font-size: 9.5px;
        font-weight: 500;
        letter-spacing: 2px;
        text-transform: uppercase;
        color: var(--accent);
        margin-bottom: 6px;
      }

      .skill-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }

      .skill-tag {
        font-size: 10.5px;
        color: var(--accent);
        background: var(--accent-light);
        border: 1px solid #c5d4e8;
        padding: 2px 7px;
        border-radius: 3px;
        font-weight: 400;
      }

      .skill-note {
        font-size: 10px;
        color: var(--light);
        margin-top: 5px;
      }

      .two-col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
      }

      .project-list {
        display: grid;
        gap: 14px;
      }

      .project-copy,
      .text-copy {
        font-size: 11.5px;
        color: var(--mid);
        line-height: 1.55;
      }

      @media print {
        body {
          padding: 0;
          background: white;
        }
        .page {
          box-shadow: none;
          max-width: 100%;
        }
        .body {
          padding: 24px 44px 36px;
        }
      }
    </style>
  </head>
  <body>
    <div class="page">
${renderHeader(doc.headerLines)}

      <div class="body">
${doc.sections.map(renderSection).join("\n\n")}
      </div>
    </div>
  </body>
</html>
`;
}

const document = parseDocument(markdown);
fs.writeFileSync(outputPath, renderPage(document), "utf8");
console.log(`HTML written to ${outputPath}`);

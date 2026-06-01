# CV Editing

Edit `cv.md` for normal CV content. Then run:

```powershell
npm run html
npm run pdf
```

Or run both:

```powershell
npm run build
```

## Section Types

Start a section with a directive:

```markdown
<!-- cv:section type="experience" title="Experience" -->
```

Supported types:

- `experience`: job-style entries with title, date, role, and bullets.
- `education`: education entries with optional `Badges:` and detail lines.
- `skills`: skill groups with comma-separated tags.
- `projects`: project cards. Add `columns="2"` for a two-column layout.
- `text`: simple paragraphs.
- `html`: raw HTML inside the normal CV section wrapper, useful when you want a custom-looking section.

## Custom Section Example

```markdown
<!-- cv:section type="html" title="Awards" -->

<div class="two-col">
  <p class="text-copy"><strong>Hackathon Winner</strong><br />Built an AI demo...</p>
  <p class="text-copy"><strong>Scholarship</strong><br />Awarded for...</p>
</div>
```

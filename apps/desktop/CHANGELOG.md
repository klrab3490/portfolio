# Portfolio Studio changelog

Each `## x.y.z` section becomes the notes of that version's GitHub release (see
`.github/workflows/release-desktop.yml`). A release tag without a section here fails before
anything is built, so add the section in the same change as the version bump.

Write for the person using the app: what they'll notice, not how it was built.

## 3.1.12

### Improved

- More updates to the tools used to build and package the app, replacing ones that are no longer maintained. Nothing changes in how you use it.

## 3.1.11

### Improved

- Security updates to the tools used to build and package the app. Nothing changes in how you use it.

## 3.1.10

### Changed

- The app icon is back to the Portfolio Studio **P** logo, now also used by the portfolio website.

## 3.1.9

### New

- Every release now comes with notes like these, so you can see what changed before you update.
- **Check for Updates…** shows what's new in the latest version right in the dialog.

## 3.1.8

### New

- New app icon: the orange **RA** monogram from the portfolio website, on every platform.

## 3.1.7

### Improved

- Updated Electron to 45.8.3 (maintenance and security fixes).

## 3.1.6

### Improved

- The project editor is split into clear sections: **Details**, **Organise**, **Links**,
  **Cover image** and **Visibility**, with **Save changes** always visible at the top.
- Tech stack shows chips as you type; **Published** and **Featured** are switches with a short
  explanation.
- The project list shows cover thumbnails, a **Draft** badge and count, and a search box for title,
  category, year or tech. Edit and delete appear when you hover a project.

### Fixed

- Dark mode: the editor background is properly dark, and text boxes and the Category menu are
  readable.

## 3.1.5

### New

- **View → Theme** lets you pick **System**, **Light** or **Dark**. System is the default and
  follows your computer's setting. Your choice is remembered.

## 3.1.4

### New

- **Info** menu with the app version, **Check for Updates…**, **What's New**, all releases and a
  link to report an issue.
- Dark mode that follows your system's appearance.

## 3.1.3

### New

- **Copy to Supabase**: a cover hosted elsewhere (for example a GitHub link) can be copied into
  your Supabase Storage with one click, so the website serves it itself.
- GitHub file links (`github.com/…/blob/…`) are turned into direct image links automatically.

## 3.1.2

### Fixed

- Covers saved as website paths (like `/projects/cover.jpg`) now show a preview. The first time,
  Studio asks for your website's address.

## 3.1.1

### Fixed

- The Linux AppImage builds again.

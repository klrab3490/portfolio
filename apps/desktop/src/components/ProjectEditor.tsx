import type { StudioClient } from "../lib/supabase";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { CheckCircle2, ImagePlus, Save, UploadCloud } from "lucide-react";
import { slugify } from "../lib/projects";
import type { ProjectForm } from "../lib/projectForm";
import { ACCEPTED_IMAGE_TYPES, shrinkToWebp, validateImageFile } from "../lib/image";
import { PROJECT_ASSETS_BUCKET } from "../hooks/useProjects";
import CoverPreview from "./CoverPreview";
import { cardClass, fieldClass, labelClass, sectionTitleClass } from "../lib/ui";
import { bridgeErrorMessage } from "../lib/github";

interface Props {
  client: StudioClient;
  form: ProjectForm;
  setForm: Dispatch<SetStateAction<ProjectForm>>;
  slugTouched: boolean;
  setSlugTouched: (touched: boolean) => void;
  notice: string;
  errorMsg: string;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}

export default function ProjectEditor({
  client,
  form,
  setForm,
  slugTouched,
  setSlugTouched,
  notice,
  errorMsg,
  saving,
  onSubmit,
  onError,
  onNotice,
}: Props) {
  const [uploading, setUploading] = useState(false);

  /** Shrinks an image to WebP, stores it in the project-assets bucket and uses it as the cover. */
  async function uploadCover(file: Blob, successNotice: string): Promise<void> {
    const invalid = validateImageFile(file);
    if (invalid) {
      onError(invalid);
      return;
    }

    const base = slugify(form.slug || form.title || "project");
    const path = `projects/${base}-${Date.now()}.webp`;

    setUploading(true);
    onError("");
    try {
      // At most 1600px wide, WebP: covers stay small for the website.
      const image = await shrinkToWebp(file);
      const { error: uploadError } = await client.storage
        .from(PROJECT_ASSETS_BUCKET)
        .upload(path, image, { upsert: true, contentType: "image/webp" });
      if (uploadError) {
        onError(`Image upload failed: ${uploadError.message}`);
        return;
      }
    } catch (err) {
      onError(`Image upload failed: ${err instanceof Error ? err.message : String(err)}`);
      return;
    } finally {
      setUploading(false);
    }

    const { data: pub } = client.storage.from(PROJECT_ASSETS_BUCKET).getPublicUrl(path);
    setForm((prev) => ({
      ...prev,
      image_url: pub.publicUrl,
      image_path: path,
    }));
    onNotice(successNotice);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    // Clear the picker so choosing the same file again still triggers a change.
    input.value = "";
    if (!file) return;
    await uploadCover(file, "Image uploaded to Supabase Storage.");
  }

  /** "Copy to Supabase": download a GitHub, website or other https image and store it. */
  async function handleCopyToStorage(url: string) {
    const images = window.studio?.images;
    if (!images) {
      onError("Copying images works in the desktop app only.");
      return;
    }
    setUploading(true);
    onError("");
    let blob: Blob;
    try {
      const { type, data } = await images.fetch(url);
      blob = new Blob([new Uint8Array(data)], { type });
    } catch (err) {
      setUploading(false);
      onError(bridgeErrorMessage(err));
      return;
    }
    await uploadCover(blob, "Image copied to Supabase Storage. Save the project to keep it.");
  }

  const techChips = form.techStackInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <main className="col-span-8 overflow-y-auto bg-stone-100 dark:bg-stone-950">
      <form onSubmit={onSubmit} className="mx-auto max-w-3xl px-6 pb-10">
        {/* Header stays in view so Save is always one click away. */}
        <div className="sticky top-0 z-10 -mx-6 mb-5 flex items-center justify-between gap-4 border-b border-stone-200 bg-stone-100/90 px-6 py-4 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-stone-900 dark:text-stone-100">
              {form.id ? form.title || "Untitled project" : "New project"}
            </h2>
            <p className="truncate text-xs text-stone-500 dark:text-stone-400">
              {form.id ? `Editing /projects/${form.slug}` : "Fill in the details, then create it."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {notice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {notice}
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-orange-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : form.id ? "Save changes" : "Create project"}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        <div className="space-y-5">
          <section className={cardClass}>
            <h3 className={sectionTitleClass}>Details</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-title" className={labelClass}>
                    Title
                  </label>
                  <input
                    id="pf-title"
                    required
                    value={form.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title: val,
                        slug: slugTouched ? prev.slug : slugify(val),
                      }));
                    }}
                    placeholder="Market Pulse"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="pf-slug" className={labelClass}>
                    Slug
                  </label>
                  <div className="flex items-stretch">
                    <span className="flex items-center rounded-l-lg border border-r-0 border-stone-300 bg-stone-50 px-2.5 font-mono text-xs text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400">
                      /projects/
                    </span>
                    <input
                      id="pf-slug"
                      required
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm((prev) => ({ ...prev, slug: e.target.value }));
                      }}
                      placeholder="market-pulse"
                      className={`${fieldClass} rounded-l-none font-mono`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="pf-tagline" className={labelClass}>
                  Tagline
                </label>
                <input
                  id="pf-tagline"
                  value={form.tagline}
                  onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                  placeholder="One-line summary shown on the card"
                  className={fieldClass}
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="pf-description" className={labelClass}>
                    Description
                  </label>
                  <span className="text-[11px] text-stone-400 dark:text-stone-500">
                    {form.description.length} characters
                  </span>
                </div>
                <textarea
                  id="pf-description"
                  required
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="What it does, who it's for, and what's interesting about how it's built."
                  className={`${fieldClass} resize-y leading-relaxed`}
                />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <h3 className={sectionTitleClass}>Organise</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="pf-category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="pf-category"
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className={fieldClass}
                  >
                    {["Web", "Mobile", "Hardware", "AI", "Desktop", "Tooling"].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pf-year" className={labelClass}>
                    Year
                  </label>
                  <input
                    id="pf-year"
                    inputMode="numeric"
                    value={form.year}
                    onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="pf-sort" className={labelClass}>
                    Sort order
                  </label>
                  <input
                    id="pf-sort"
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm((prev) => ({ ...prev, sort_order: Number(e.target.value) }))}
                    className={fieldClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pf-tech" className={labelClass}>
                  Tech stack <span className="font-normal text-stone-400 dark:text-stone-500">(comma-separated)</span>
                </label>
                <input
                  id="pf-tech"
                  value={form.techStackInput}
                  onChange={(e) => setForm((prev) => ({ ...prev, techStackInput: e.target.value }))}
                  placeholder="Next.js, Supabase, Tailwind CSS"
                  className={fieldClass}
                />
                {techChips.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {techChips.map((t, i) => (
                      <span
                        key={`${t}-${i}`}
                        className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <h3 className={sectionTitleClass}>Links</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="pf-github" className={labelClass}>
                  GitHub URL
                </label>
                <input
                  id="pf-github"
                  type="url"
                  value={form.github_url}
                  onChange={(e) => setForm((prev) => ({ ...prev, github_url: e.target.value }))}
                  placeholder="https://github.com/you/repo"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="pf-live" className={labelClass}>
                  Live URL
                </label>
                <input
                  id="pf-live"
                  type="url"
                  value={form.live_url}
                  onChange={(e) => setForm((prev) => ({ ...prev, live_url: e.target.value }))}
                  placeholder="https://…"
                  className={fieldClass}
                />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className={`${sectionTitleClass} mb-0 flex items-center gap-1.5`}>
                <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                Cover image
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800">
                <UploadCloud className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload image"}
                <input
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES.join(",")}
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
            <input
              aria-label="Cover image URL"
              value={form.image_url}
              onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))}
              placeholder="Upload, or paste an image URL, GitHub file link or site path (/projects/…)"
              className={`${fieldClass} text-xs`}
            />
            {form.image_url.trim() && (
              <CoverPreview src={form.image_url} onCopy={handleCopyToStorage} copying={uploading} />
            )}
          </section>

          <section className={cardClass}>
            <h3 className={sectionTitleClass}>Visibility</h3>
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              <Toggle
                label="Published"
                description="Shown on the website. Turn off to keep it as a draft."
                checked={form.is_published}
                onChange={(v) => setForm((prev) => ({ ...prev, is_published: v }))}
              />
              <Toggle
                label="Featured on home page"
                description="Listed in the featured section of the home page."
                checked={form.featured}
                onChange={(v) => setForm((prev) => ({ ...prev, featured: v }))}
              />
            </div>
          </section>
        </div>
      </form>
    </main>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <span>
        <span className="block text-sm font-medium text-stone-900 dark:text-stone-100">{label}</span>
        <span className="block text-xs text-stone-500 dark:text-stone-400">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-stone-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-orange-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500/40 dark:bg-stone-700"
      />
    </label>
  );
}

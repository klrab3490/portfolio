import type { StudioClient } from "../lib/supabase";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { CheckCircle2, ImagePlus, Save, UploadCloud } from "lucide-react";
import { slugify } from "../lib/projects";
import type { ProjectForm } from "../lib/projectForm";
import { ACCEPTED_IMAGE_TYPES, shrinkToWebp, validateImageFile } from "../lib/image";
import { PROJECT_ASSETS_BUCKET } from "../hooks/useProjects";
import CoverPreview from "./CoverPreview";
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

  return (
    <main className="col-span-8 overflow-y-auto p-6">
      <form
        onSubmit={onSubmit}
        className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            {form.id ? "Edit project" : "Add new project"}
          </h2>
          {notice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {notice}
            </span>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:text-red-300 dark:bg-red-950/40">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Title
            </label>
            <input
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
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Slug
            </label>
            <input
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((prev) => ({ ...prev, slug: e.target.value }));
              }}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm dark:border-stone-700"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Tagline
          </label>
          <input
            value={form.tagline}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, tagline: e.target.value }))
            }
            placeholder="One-line summary"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Description
          </label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category: e.target.value }))
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
            >
              <option value="Web">Web</option>
              <option value="Mobile">Mobile</option>
              <option value="Hardware">Hardware</option>
              <option value="AI">AI</option>
              <option value="Desktop">Desktop</option>
              <option value="Tooling">Tooling</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Year
            </label>
            <input
              value={form.year}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, year: e.target.value }))
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Sort order
            </label>
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  sort_order: Number(e.target.value),
                }))
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Tech stack (comma-separated)
          </label>
          <input
            value={form.techStackInput}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, techStackInput: e.target.value }))
            }
            placeholder="Next.js, Supabase, Tailwind CSS"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              GitHub URL
            </label>
            <input
              type="url"
              value={form.github_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, github_url: e.target.value }))
              }
              placeholder="https://github.com/klrab3490/..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
              Live URL
            </label>
            <input
              type="url"
              value={form.live_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, live_url: e.target.value }))
              }
              placeholder="https://..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-800/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
              <ImagePlus className="h-4 w-4" />
              Cover image
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-700 dark:text-stone-200 dark:bg-stone-900">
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
            value={form.image_url}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, image_url: e.target.value }))
            }
            placeholder="Upload, or paste an image URL, GitHub file link or site path (/projects/…)"
            className="mt-3 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-900"
          />

          {form.image_url.trim() && (
            <CoverPreview src={form.image_url} onCopy={handleCopyToStorage} copying={uploading} />
          )}
        </div>

        <div className="flex items-center gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, featured: e.target.checked }))
              }
            />
            Featured on home page
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  is_published: e.target.checked,
                }))
              }
            />
            Published
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
          >
            <Save className="h-4 w-4" />
            {saving
              ? "Saving..."
              : form.id
                ? "Save changes"
                : "Create project"}
          </button>
        </div>
      </form>
    </main>
  );
}

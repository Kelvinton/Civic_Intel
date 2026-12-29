import { useEffect, useState } from "react";
import RichTextEditor from "./RichTextEditor.jsx";
import { API_BASE_URL, apiRequest } from "../../api/api.js";

function AdminContent() {
    const [showUploadForm, setShowUploadForm] = useState(false);
    const [contentItems, setContentItems] = useState([]);
    const [contentLoading, setContentLoading] = useState(true);
    const [contentError, setContentError] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [editingItem, setEditingItem] = useState(null);
    const [pendingEditImages, setPendingEditImages] = useState([]);
    const [savingEdit, setSavingEdit] = useState(false);
    const [editError, setEditError] = useState("");
    const [loadingEditId, setLoadingEditId] = useState(null);
    const [selectedImageIds, setSelectedImageIds] = useState([]);

    const [mediaOptions, setMediaOptions] = useState({
        indicators: [],
        categories: [],
        years: [],
    });

    const [uploadForm, setUploadForm] = useState({
        title: "",
        category: "",
        source: "",
        description: "",
        indicator: "",
        featured: false,
        content: "",
        published_at: "",
        image: null,
    });

    const [pendingUploadImages, setPendingUploadImages] = useState([]);

    function handleUploadChange(e) {
        const { name, value, type, checked, files } = e.target;

        if (type === "file") {
            const file = files[0];

            const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

            if (file && !allowedTypes.includes(file.type)) {
            alert("Only PNG, JPEG, and WebP images are allowed.");
            e.target.value = "";
            return;
            }

            if (file && file.size > 2 * 1024 * 1024) {
            alert("Image must not exceed 2 MB.");
            e.target.value = "";
            return;
            }
        }

        setUploadForm((prev) => ({
            ...prev,
            [name]:
            type === "checkbox"
                ? checked
                : type === "file"
                ? files[0]
                : value,
        }));
    }

    function replaceInlineImageUrls(content, pendingImages, uploadedImages) {
        const parser = new DOMParser();
        const document = parser.parseFromString(content || "", "text/html");

        pendingImages.forEach((pendingImage, index) => {
            const figure = document.querySelector(
            `figure[data-type="image-with-caption"][data-upload-id="${pendingImage.uploadId}"]`
            );

            const uploadedImage = uploadedImages[index];

            if (!figure || !uploadedImage) return;

            const image = figure.querySelector("img");

            if (image) {
            image.setAttribute(
                "src",
                new URL(uploadedImage.url, API_BASE_URL).toString()
            );
            }

            figure.removeAttribute("data-upload-id");
        });

        return document.body.innerHTML;
    }

    async function uploadInlineImages(mediaId, pendingImages, existingImages = []) {
        if (!pendingImages.length) return [];

        const formData = new FormData();

        pendingImages.forEach(({ file }) => {
            formData.append("images", file);
        });

        const captions = pendingImages.map(
            ({ caption }) => caption || null
        );

        formData.append("image_captions", JSON.stringify(captions));

        await apiRequest(`/media/${mediaId}/images`, {
            method: "POST",
            body: formData,
        });

        const savedImages = await apiRequest(
            `/media/${mediaId}/images`
        );

        const existingIds = new Set(
            existingImages.map((image) => image.id)
        );

        return savedImages
        .filter((image) => !existingIds.has(image.id))
        .sort((a, b) => a.position - b.position);
    }

    async function handleUploadSubmit(e) {
        e.preventDefault();

        const formData = new FormData();

        formData.append("title", uploadForm.title);
        formData.append("category", uploadForm.category);
        formData.append("source", uploadForm.source);
        formData.append("image", uploadForm.image);

        if (uploadForm.description) {
            formData.append("description", uploadForm.description);
        }

        if (uploadForm.indicator) {
            formData.append("indicator", uploadForm.indicator);
        }

        formData.append("featured", uploadForm.featured);

        if (uploadForm.content && pendingUploadImages.length === 0) {
        formData.append("content", uploadForm.content);
        }

        if (uploadForm.published_at) {
            const scheduledDate = new Date(
                uploadForm.published_at
            ).toISOString();

            formData.append("published_at", scheduledDate);
        }

        setUploading(true);
        setUploadError("");

        try {
            let result = await apiRequest("/media", {
            method: "POST",
            body: formData,
            });

            if (pendingUploadImages.length > 0) {
            const uploadedImages = await uploadInlineImages(
                result.id,
                pendingUploadImages
            );

            const finalContent = replaceInlineImageUrls(
                uploadForm.content,
                pendingUploadImages,
                uploadedImages
            );

            const contentFormData = new FormData();
            contentFormData.append("content", finalContent);

            result = await apiRequest(`/media/${result.id}`, {
                method: "PATCH",
                body: contentFormData,
            });
            }

            setContentItems((prev) => [result, ...prev]);
            pendingUploadImages.forEach((image) => {
            URL.revokeObjectURL(image.previewUrl);
            });

            setPendingUploadImages([]);

            setUploadForm({
            title: "",
            category: "",
            source: "",
            description: "",
            indicator: "",
            featured: false,
            content: "",
            published_at: "",
            image: null,
            });

            setShowUploadForm(false);
        } catch (error) {
        setUploadError(error.message || "Failed to upload content.");
        } finally {
        setUploading(false);
        }
    }

    async function handleDeleteContent(mediaId) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this content? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            await apiRequest(`/media/${mediaId}`, {
                method: "DELETE",
            });

            setContentItems((prev) =>
                prev.filter((item) => item.id !== mediaId)
            );
        } catch (error) {
            alert(error.message || "Failed to delete content.");
        }
    }

    async function handleEditContent(item) {
        try {
            setLoadingEditId(item.id);
            setEditError("");

            const fullItem = await apiRequest(`/media/${item.id}`);
            
            setEditingItem({
                ...fullItem,
                image: null,
            });
        } catch (error) {
            setEditError(error.message || "Failed to load content for editing.");
        } finally {
            setLoadingEditId(null);
        }
    }

    function handleImageSelection(imageId) {
        setSelectedImageIds((prev) =>
            prev.includes(imageId)
                ? prev.filter((id) => id !== imageId)
                : [...prev, imageId]
        );
    }

    function removeSelectedImagesFromContent(content, selectedImages) {
        const parser = new DOMParser();
        const document = parser.parseFromString(
            content || "",
            "text/html"
        );

        const figures = Array.from(
            document.querySelectorAll(
                'figure[data-type="image-with-caption"]'
            )
        );

        // Remove from highest position to lowest so indexes remain valid.
        const positions = selectedImages
            .map((image) => Number(image.position))
            .sort((a, b) => b - a);

        positions.forEach((position) => {
            if (
                Number.isInteger(position) &&
                position >= 0 &&
                position < figures.length
            ) {
                figures[position].remove();
            }
        });

        return document.body.innerHTML;
    }

    async function handleDeleteSelectedImages() {
        if (!editingItem || selectedImageIds.length === 0) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${selectedImageIds.length} selected image(s)? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            const selectedImages = editingItem.images.filter((image) =>
                selectedImageIds.includes(image.id)
            );

            // Remove selected images from the article HTML.
            const updatedContent = removeSelectedImagesFromContent(
                editingItem.content,
                selectedImages
            );

            // Save the updated article content.
            const contentFormData = new FormData();
            contentFormData.append("content", updatedContent);

            await apiRequest(`/media/${editingItem.id}`, {
                method: "PATCH",
                body: contentFormData,
            });

            // Delete the selected image records from the backend.
            for (const image of selectedImages) {
                await apiRequest(
                    `/media/${editingItem.id}/images/${image.id}`,
                    { method: "DELETE" }
                );
            }

            // Update the editor state.
            setEditingItem((prev) => ({
                ...prev,
                content: updatedContent,
                images: prev.images.filter(
                    (image) => !selectedImageIds.includes(image.id)
                ),
            }));

            setSelectedImageIds([]);

            alert("Selected images deleted successfully.");
        } catch (error) {
            alert(error.message || "Failed to delete selected images.");
        }
    }


    function handleEditChange(e) {
        const { name, value, type, checked, files } = e.target;

        if (type === "file") {
            const file = files[0];

            const allowedTypes = [
                "image/png",
                "image/jpeg",
                "image/webp",
            ];

            if (file && !allowedTypes.includes(file.type)) {
                alert("Only PNG, JPEG, and WebP images are allowed.");
                e.target.value = "";
                return;
            }

            if (file && file.size > 2 * 1024 * 1024) {
                alert("Image must not exceed 2 MB.");
                e.target.value = "";
                return;
            }
        }

        setEditingItem((prev) => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? checked
                    : type === "file"
                    ? files[0]
                    : value,
        }));
    }

    async function handleUpdateContent(e) {
        e.preventDefault();

        if (!editingItem) return;

        const formData = new FormData();

        formData.append("title", editingItem.title);
        formData.append("source", editingItem.source);
        formData.append("description", editingItem.description || "");
        if (pendingEditImages.length === 0) {
        formData.append("content", editingItem.content || "");
        }
        formData.append("featured", String(editingItem.featured));

        if (editingItem.image) {
            formData.append("image", editingItem.image);
        }

        try {
            setSavingEdit(true);
            setEditError("");

            let updatedItem;

            if (pendingEditImages.length > 0) {
            const uploadedImages = await uploadInlineImages(
                editingItem.id,
                pendingEditImages,
                editingItem.images || []
            );

            const finalContent = replaceInlineImageUrls(
                editingItem.content || "",
                pendingEditImages,
                uploadedImages
            );

            formData.append("content", finalContent);
            }

            updatedItem = await apiRequest(
            `/media/${editingItem.id}`,
            {
                method: "PATCH",
                body: formData,
            }
            );

            setContentItems((prev) =>
                prev.map((item) =>
                    item.id === updatedItem.id ? updatedItem : item
                )
            );

            pendingEditImages.forEach((image) => {
            URL.revokeObjectURL(image.previewUrl);
            });

            setPendingEditImages([]);

            setEditingItem(null);
        } catch (error) {
            setEditError(error.message || "Failed to update content.");
        } finally {
            setSavingEdit(false);
        }
    }

  useEffect(() => {
    async function fetchContent() {
        try {
        setContentLoading(true);
        setContentError("");

        const data = await apiRequest("/media?limit=50&offset=0");
        setContentItems(data.items || []);
        const options = await apiRequest("/media/options");
        setMediaOptions(options);

        } catch (error) {
        setContentError(error.message || "Failed to load content.");
        } finally {
        setContentLoading(false);
        }
    }

    fetchContent();
    }, []);

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3C5D] sm:text-3xl">
            Content Upload
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Add articles, infographics, photos, or short videos for the
            Media gallery and weekly releases.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUploadForm(true)}
          className="w-full rounded-full bg-[#1F7A3F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#176333] sm:w-auto"
        >
          +Add New Upload
        </button>
      </div>

      {/* Content Library */}
      {!showUploadForm && !editingItem && (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <h2 className="mb-5 text-lg font-bold text-gray-900 sm:text-xl">
            Content library
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-left">
                <thead>
                <tr className="bg-[#E7ECEF] text-sm font-semibold text-[#0B3C5D]">
                    <th className="px-4 py-3">TITLE</th>
                    <th className="px-4 py-3">CATEGORY</th>
                    <th className="px-4 py-3">INDICATOR</th>
                    <th className="px-4 py-3">FEATURED</th>
                    <th className="px-4 py-3">PUBLISHED</th>
                    <th className="px-4 py-3 text-center">ACTION</th>
                </tr>
                </thead>

                <tbody>
                    {contentLoading ? (
                        <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-500">
                            Loading content...
                        </td>
                        </tr>
                    ) : contentError ? (
                        <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-red-500">
                            {contentError}
                        </td>
                        </tr>
                    ) : contentItems.length === 0 ? (
                        <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-500">
                            No content records found.
                        </td>
                        </tr>
                    ) : (
                        contentItems.map((item) => (
                        <tr key={item.id} className="border-t border-gray-200">
                            <td className="px-4 py-4 text-sm font-medium text-gray-900">
                            {item.title}
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-600">
                            {item.category || "—"}
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-600">
                            {item.indicator || "—"}
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-600">
                            {item.featured ? "Yes" : "No"}
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-600">
                            {item.published_on
                                ? new Date(item.published_on).toLocaleDateString()
                                : "—"}
                            </td>

                            <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleEditContent(item)}
                                        disabled={loadingEditId !== null}
                                        className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {loadingEditId === item.id ? "Loading..." : "Edit"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteContent(item.id)}
                                        className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </td>
                            
                        </tr>
                        ))
                    )}
                    </tbody>
            </table>
            </div>
        </section>
      )}

      {/* Upload Form */}
      {showUploadForm && !editingItem && (
        <div className="min-w-0 space-y-6">
            <button
            onClick={() => setShowUploadForm(false)}
            className="text-sm text-gray-600 hover:text-gray-900"
            >
            ← Back to Content Library
            </button>

            <div>
            <h2 className="text-xl font-semibold text-gray-900">
                New Content Upload
            </h2>
            <p className="mt-1 text-sm text-gray-500">
                Add new content to the CivicIntel media library.
            </p>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-5">
                {uploadError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {uploadError}
                    </div>
                )}
                <div>
                    <label
                    htmlFor="title"
                    className="mb-2 block text-sm font-medium text-gray-700"
                    >
                    Content Title *
                    </label>

                    <input
                    id="title"
                    name="title"
                    type="text"
                    value={uploadForm.title}
                    onChange={handleUploadChange}
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="Enter content title"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    />
                </div>

                <div>
                    <label
                        htmlFor="category"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Category *
                    </label>

                    <select
                        id="category"
                        name="category"
                        value={uploadForm.category}
                        onChange={handleUploadChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    >
                        <option value="">Select category</option>
                        <option value="health">Health</option>
                        <option value="education">Education</option>
                        <option value="governance">Governance</option>
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="source"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Source *
                    </label>

                    <input
                        id="source"
                        name="source"
                        type="text"
                        value={uploadForm.source}
                        onChange={handleUploadChange}
                        required
                        minLength={2}
                        maxLength={150}
                        placeholder="Enter content source"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    />
                </div>

                <div>
                    <label
                        htmlFor="description"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Short Description
                    </label>

                    <textarea
                        id="description"
                        name="description"
                        value={uploadForm.description}
                        onChange={handleUploadChange}
                        maxLength={400}
                        rows={3}
                        placeholder="Write a short description of this content"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                        {uploadForm.description.length}/400 characters
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <input
                        id="featured"
                        name="featured"
                        type="checkbox"
                        checked={uploadForm.featured}
                        onChange={handleUploadChange}
                        className="h-4 w-4 accent-green-700"
                    />

                    <label
                        htmlFor="featured"
                        className="text-sm font-medium text-gray-700"
                    >
                        Feature this content
                    </label>
                </div>

                
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        Full Article Content
                    </label>

                    <RichTextEditor
                        value={uploadForm.content}
                        onChange={(content) =>
                            setUploadForm((prev) => ({ ...prev, content }))
                        }
                        onImageFileSelect={(image) =>
                            setPendingUploadImages((prev) => [...prev, image])
                        }
                        placeholder="Write your full article or report here..."
                        />
                </div>


                <div>
                    <label
                        htmlFor="indicator"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Related Indicator
                    </label>

                    <select
                        id="indicator"
                        name="indicator"
                        value={uploadForm.indicator}
                        onChange={handleUploadChange}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    >
                        <option value="">No indicator selected</option>

                        {mediaOptions.indicators.map((indicator) => (
                        <option key={indicator.key} value={indicator.key}>
                            {indicator.name}
                        </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="image"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Cover Image *
                    </label>

                    <input
                        id="image"
                        name="image"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleUploadChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-green-700 hover:file:bg-green-100"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                        PNG, JPEG or WebP. Maximum file size: 2 MB.
                    </p>
                </div>

                <div>
                    <label
                        htmlFor="published_at"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Schedule Publication (Optional)
                    </label>

                    <input
                        id="published_at"
                        name="published_at"
                        type="datetime-local"
                        value={uploadForm.published_at}
                        onChange={handleUploadChange}
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                        Leave empty to publish immediately.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={() => setShowUploadForm(false)}
                        className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 w-full sm:w-auto"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={uploading}
                        className="rounded-lg w-full sm:w-auto bg-green-700 px-5 py-3 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                        {uploading ? "Publishing..." : "Publish Content"}
                    </button>
                </div>
            </form>
        </div>
       )}

        {editingItem && (
            <div className="min-w-0 space-y-6">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
                        Edit Content
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Update the details of this content.
                    </p>
                </div>

                <form onSubmit={handleUpdateContent} className="space-y-5">
                    {editError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {editError}
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="edit-title"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Content Title *
                        </label>

                        <input
                            id="edit-title"
                            name="title"
                            type="text"
                            value={editingItem.title || ""}
                            onChange={handleEditChange}
                            required
                            minLength={3}
                            maxLength={200}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="edit-source"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Source *
                        </label>

                        <input
                            id="edit-source"
                            name="source"
                            type="text"
                            value={editingItem.source || ""}
                            onChange={handleEditChange}
                            required
                            minLength={2}
                            maxLength={150}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="edit-description"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Short Description
                        </label>

                        <textarea
                            id="edit-description"
                            name="description"
                            value={editingItem.description || ""}
                            onChange={handleEditChange}
                            maxLength={400}
                            rows={3}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-700 focus:ring-1 focus:ring-green-700"
                        />

                        <p className="mt-1 text-xs text-gray-500">
                            {(editingItem.description || "").length}/400 characters
                        </p>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Full Article Content
                        </label>

                        <RichTextEditor
                        value={editingItem.content || ""}
                        onChange={(content) =>
                            setEditingItem((prev) => ({ ...prev, content }))
                        }
                        onImageFileSelect={(image) =>
                            setPendingEditImages((prev) => [...prev, image])
                        }
                        placeholder="Edit your full article or report here..."
                        />

                        <p className="mt-1 text-xs text-gray-500">
                            {(editingItem.content || "").length}/50,000 characters
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            id="edit-featured"
                            name="featured"
                            type="checkbox"
                            checked={Boolean(editingItem.featured)}
                            onChange={handleEditChange}
                            className="h-4 w-4 accent-green-700"
                        />

                        <label
                            htmlFor="edit-featured"
                            className="text-sm font-medium text-gray-700"
                        >
                            Feature this content
                        </label>
                    </div>

                    {/* Existing Article Images */}
                    <div>
                        <h3 className="mb-3 text-sm font-semibold text-gray-700">
                            Article Images ({editingItem.images?.length || 0})
                        </h3>
                        {selectedImageIds.length > 0 && (
                            <button
                                type="button"
                                onClick={handleDeleteSelectedImages}
                                className="mb-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                            >
                                Delete Selected ({selectedImageIds.length})
                            </button>
                        )}

                        {editingItem.images?.length > 0 ? (
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                                
                            {editingItem.images.map((image) => (
                                <div
                                    key={image.id}
                                    className={`overflow-hidden rounded-lg border ${
                                        selectedImageIds.includes(image.id)
                                            ? "border-red-500 ring-2 ring-red-100"
                                            : "border-gray-200"
                                    }`}
                                >
                                    <div className="relative">
                                        <img
                                            src={`${API_BASE_URL.replace(/\/api\/v1$/, "")}${image.url}`}
                                            alt={image.caption || "Article image"}
                                            className="h-32 w-full object-cover"
                                        />

                                        <label className="absolute left-2 top-2 flex cursor-pointer items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-xs shadow">
                                            <input
                                                type="checkbox"
                                                checked={selectedImageIds.includes(image.id)}
                                                onChange={() => handleImageSelection(image.id)}
                                                className="h-4 w-4 accent-red-600"
                                            />
                                            Select
                                        </label>
                                    </div>

                                    <div className="p-2">
                                        <p className="text-xs text-gray-600">
                                            {image.caption || "No caption"}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Position: {image.position}
                                        </p>
                                    </div>
                                </div>
                            ))}

                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">
                                No additional article images.
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="edit-image"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Replace Cover Image (Optional)
                        </label>

                        <input
                            id="edit-image"
                            name="image"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleEditChange}
                            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-green-700 hover:file:bg-green-100"
                        />

                        <p className="mt-1 text-xs text-gray-500">
                            Leave empty to keep the current image. PNG, JPEG or WebP, maximum 2 MB.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            disabled={savingEdit}
                            className="rounded-lg border w-full sm:w-auto border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={savingEdit}
                            className="rounded-lg bg-green-700 px-5 py-3 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60 w-full sm:w-auto"
                        >
                            {savingEdit ? "Saving Changes..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        )}
    </div>
  );
}

export default AdminContent;
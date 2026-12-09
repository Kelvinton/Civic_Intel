
import { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import ImageWithCaption from "./ImageWithCaption.jsx";

const buttonClass = (active = false) =>
  `rounded-md border px-3 py-2 text-sm font-medium transition ${
    active
      ? "border-[#0B3C5D] bg-[#0B3C5D] text-white"
      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
  }`;

  export default function RichTextEditor({
    value = "",
    onChange,
    onImageFileSelect,
    placeholder = "Write your article here...",
  }) {
  const imageInputRef = useRef(null);
  const editor = useEditor({
    immediatelyRender: false,

    extensions: [
      StarterKit.configure({ link: false }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      ImageWithCaption,
    ],

    content: value,

    onUpdate: ({ editor }) => {
  const html = editor.getHTML();

  console.log("EDITOR HTML:", html);

  onChange?.(html);
},

    editorProps: {
      attributes: {
        class:
          "min-h-[220px] px-4 py-3 text-[15px] leading-7 text-gray-700 outline-none",
        "data-placeholder": placeholder,
      },
    },
  });

  useEffect(() => {
    if (!editor) return;

    const currentContent = editor.getHTML();

    if (value !== currentContent) {
      editor.commands.setContent(value || "", {
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  if (!editor) return null;

  const insertImageWithCaption = () => {
    imageInputRef.current?.click();
  };

  const handleImageFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      window.alert("Please select a PNG, JPEG, WebP, or GIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      window.alert("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    const caption = window.prompt("Enter an image caption:");

    if (caption === null) {
      event.target.value = "";
      return;
    }

    const uploadId = crypto.randomUUID();
    const previewUrl = URL.createObjectURL(file);

    editor.chain().focus().insertContent({
      type: "imageWithCaption",
      attrs: {
        src: previewUrl,
        alt: caption.trim(),
        caption: caption.trim(),
        uploadId,
      },
    }).run();

    onImageFileSelect?.({
      uploadId,
      file,
      caption: caption.trim(),
      previewUrl,
    });

    event.target.value = "";
  };

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter the link URL:", previousUrl);

    if (url === null) return;

    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    const linkUrl = url.trim();

    const isInternalLink =
      linkUrl.startsWith("/") ||
      linkUrl.startsWith(window.location.origin);

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href: linkUrl,
        target: isInternalLink ? "_self" : "_blank",
        rel: "noopener noreferrer",
      })
      .run();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-gray-300 bg-white">
      <div className="flex flex-wrap gap-2 border-b border-gray-200 bg-gray-50 p-3">
        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={buttonClass(editor.isActive("bold"))}
        >
          <strong>B</strong>
        </button>

        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={buttonClass(editor.isActive("italic"))}
        >
          <em>I</em>
        </button>


        <button
        type="button"
        title="Underline"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={buttonClass(editor.isActive("underline"))}
        >
        <u>U</u>
        </button>

        <button
        type="button"
        title="Strikethrough"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={buttonClass(editor.isActive("strike"))}
        >
        <s>S</s>
        </button>

        <button
        type="button"
        title="Blockquote"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={buttonClass(editor.isActive("blockquote"))}
        >
        “ Quote
        </button>

        <button
        type="button"
        title="Horizontal divider"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className={buttonClass()}
        >
        Divider
        </button>

        <button
        type="button"
        title="Clear formatting"
        onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
        }
        className={buttonClass()}
        >
        Clear formatting
        </button>


        <button
          type="button"
          title="Heading 1"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          className={buttonClass(
            editor.isActive("heading", { level: 1 })
          )}
        >
          H1
        </button>

        <button
          type="button"
          title="Heading 2"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={buttonClass(
            editor.isActive("heading", { level: 2 })
          )}
        >
          H2
        </button>

        <button
          type="button"
          title="Heading 3"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={buttonClass(
            editor.isActive("heading", { level: 3 })
          )}
        >
          H3
        </button>

        <button
          type="button"
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={buttonClass(editor.isActive("bulletList"))}
        >
          • List
        </button>

        <button
          type="button"
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={buttonClass(editor.isActive("orderedList"))}
        >
          1. List
        </button>

        <button
          type="button"
          title="Add or edit link"
          onClick={setLink}
          className={buttonClass(editor.isActive("link"))}
        >
          Link
        </button>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleImageFileChange}
          hidden
        />

        <button
          type="button"
          title="Remove link"
          onClick={() => editor.chain().focus().unsetLink().run()}
          disabled={!editor.isActive("link")}
          className="rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Unlink
        </button>

        <button
          type="button"
          onClick={insertImageWithCaption}
          className={buttonClass()}
        >
          Insert Image
        </button>

        <button
          type="button"
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Undo
        </button>

        <button
          type="button"
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Redo
        </button>
      </div>

      <EditorContent
        editor={editor}
        className="
          [&_h1]:mb-4
          [&_h1]:mt-7
          [&_h1]:text-3xl
          [&_h1]:font-bold
        [&_h1]:text-[#0B3C5D]
          [&_.tiptap_h2]:mb-3
          [&_.tiptap_h2]:mt-6
          [&_.tiptap_h2]:text-2xl
          [&_.tiptap_h2]:font-bold
          [&_.tiptap_h2]:text-[#0B3C5D]
          [&_.tiptap_h3]:mb-2
          [&_.tiptap_h3]:mt-5
          [&_.tiptap_h3]:text-xl
          [&_.tiptap_h3]:font-semibold
          [&_.tiptap_h3]:text-[#0B3C5D]
          [&_.tiptap_p]:mb-4
          [&_.tiptap_ul]:mb-4
          [&_.tiptap_ul]:list-disc
          [&_.tiptap_ul]:pl-6
          [&_.tiptap_ol]:mb-4
          [&_.tiptap_ol]:list-decimal
          [&_.tiptap_ol]:pl-6
          [&_.tiptap_a]:text-blue-700
          [&_.tiptap_a]:underline
        "
      />
    </div>
  );
}


import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import {
  Table,
  TableRow,
  TableHeader,
  TableCell,
} from "@tiptap/extension-table";

import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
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
  const savedTableSelection = useRef(null);
  const [highlightColor, setHighlightColor] = useState("#FEF08A");
  const [textColor, setTextColor] = useState("#111827");

  const editor = useEditor({
    immediatelyRender: false,

    extensions: [
      StarterKit.configure({ link: false }),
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

      Table.configure({
        resizable: true,
        allowTableNodeSelection: true,
      }),
      TableRow,
      TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),

      backgroundColor: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("data-background-color") ||
          element.style.backgroundColor,

        renderHTML: (attributes) => {
          if (!attributes.backgroundColor) return {};

          return {
            "data-background-color": attributes.backgroundColor,
            style: `background-color: ${attributes.backgroundColor}`,
          };
        },
      },
    };
  },
}),
      TableCell.extend({
        addAttributes() {
          return {
            ...this.parent?.(),

            backgroundColor: {
              default: null,
              parseHTML: (element) =>
                element.getAttribute("data-background-color") ||
                element.style.backgroundColor,

              renderHTML: (attributes) => {
                if (!attributes.backgroundColor) return {};

                return {
                  "data-background-color": attributes.backgroundColor,
                  style: `background-color: ${attributes.backgroundColor}`,
                };
              },
            },
          };
        },
      }),


      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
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
          "min-h-[220px] min-w-0 max-w-full px-3 py-3 text-[15px] leading-7 text-gray-700 outline-none sm:px-4",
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
    <div className="min-w-0 max-w-full overflow-hidden rounded-lg border border-gray-300 bg-white">
      <div className="sticky top-0 z-50 flex max-w-full flex-wrap gap-2 border-b border-gray-200 bg-gray-50 p-2 sm:p-3">
        {/* Custom highlight colour */}
        <label className="flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
          Highlight
          <input
            type="color"
            title="Choose highlight colour"
            value={highlightColor}
            onChange={(event) => {
              const color = event.target.value;
              setHighlightColor(color);
              editor.chain().focus().setHighlight({ color }).run();
            }}
            className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>

        <button
          type="button"
          title="Remove highlight"
          onClick={() => editor.chain().focus().unsetHighlight().run()}
          className={buttonClass()}
        >
          Remove highlight
        </button>

        {/* Custom text colour */}
        <label className="flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
          Text colour
          <input
            type="color"
            title="Choose text colour"
            value={textColor}
            onChange={(event) => {
              const color = event.target.value;
              setTextColor(color);
              editor.chain().focus().setColor(color).run();
            }}
            className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>

        <button
          type="button"
          title="Reset text colour"
          onClick={() => editor.chain().focus().unsetColor().run()}
          className={buttonClass()}
        >
          Reset colour
        </button>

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


        {/* Heading controls */}
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-100 p-2">
          <span className="text-xs font-semibold text-gray-500">
            HEADINGS
          </span>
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
        </div>

        {/* List controls */}
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-100 p-2">
          <span className="text-xs font-semibold text-gray-500">
            LISTS
          </span>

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
        </div>

        {/* Table controls */}
<div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-100 p-2">
  <span className="text-xs font-semibold text-gray-500">
    TABLE
  </span>

  <button
    type="button"
    onClick={() =>
      editor.chain().focus().insertTable({
        rows: 3,
        cols: 3,
        withHeaderRow: true,
      }).run()
    }
    className={buttonClass()}
  >
    Insert table
  </button>

  <label className="flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
  Cell background

  <input
    type="color"
    defaultValue="#E8F3EC"
    onMouseDown={() => {
      savedTableSelection.current = editor.state.selection;
    }}
    onChange={(event) => {
      const savedSelection = savedTableSelection.current;

      if (!savedSelection) return;

      try {
        editor.view.dispatch(
          editor.state.tr.setSelection(savedSelection)
        );

        editor.chain()
          .setCellAttribute("backgroundColor", event.target.value)
          .run();
      } catch (error) {
        console.error("Could not apply cell background:", error);
      }
    }}
    className="h-6 w-8 cursor-pointer border-0 bg-transparent"
  />
</label>

  <button
  type="button"
  onMouseDown={(event) => event.preventDefault()}
  onClick={() => editor.chain().focus().addRowAfter().run()}
  className={buttonClass()}
>
  + Row
</button>

<button
  type="button"
  onMouseDown={(event) => event.preventDefault()}
  onClick={() => editor.chain().focus().addColumnAfter().run()}
  className={buttonClass()}
>
  + Column
</button>

<button
  type="button"
  onMouseDown={(event) => event.preventDefault()}
  onClick={() => editor.chain().focus().deleteRow().run()}
  className={buttonClass()}
>
  Delete row
</button>

<button
  type="button"
  onMouseDown={(event) => event.preventDefault()}
  onClick={() => editor.chain().focus().deleteColumn().run()}
  className={buttonClass()}
>
  Delete column
</button>



  <button
  type="button"
  onClick={() => editor.chain().focus().deleteTable().run()}
  disabled={!editor.isActive("table")}
  className={buttonClass()}
>
  Delete table
</button>
</div>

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
          min-w-0 max-w-full overflow-x-auto
          [&_h1]:mb-4
          [&_h1]:mt-7
          [&_h1]:text-2xl sm:[&_h1]:text-3xl
          [&_h1]:font-bold
        [&_h1]:text-[#0B3C5D]
          [&_.tiptap_h2]:mb-3
          [&_.tiptap_h2]:mt-6
          [&_.tiptap_h2]:text-xl sm:[&_.tiptap_h2]:text-2xl
          [&_.tiptap_h2]:font-bold
          [&_.tiptap_h2]:text-[#0B3C5D]
          [&_.tiptap_h3]:mb-2
          [&_.tiptap_h3]:mt-5
          [&_.tiptap_h3]:text-lg sm:[&_.tiptap_h3]:text-xl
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

          [&_.tiptap_table]:w-full
          [&_.tiptap_table]:border-collapse
          [&_.tiptap_table]:my-6
          [&_.tiptap_table]:text-sm
          [&_.tiptap_th]:border
          [&_.tiptap_th]:border-gray-300
          [&_.selectedCell]:bg-blue-100
          [&_.selectedCell]:outline-1
          [&_.tiptap_th]:px-2
          [&_.tiptap_th]:py-2
          sm:[&_.tiptap_th]:px-4
          sm:[&_.tiptap_th]:py-3
          [&_.tiptap_th]:text-left
          [&_.tiptap_th]:font-semibold

          [&_.tiptap_td]:border
          [&_.tiptap_td]:border-gray-300
          [&_.tiptap_td]:px-2
          [&_.tiptap_td]:py-2
          sm:[&_.tiptap_td]:px-4
          sm:[&_.tiptap_td]:py-3
          [&_.tiptap_td]:text-gray-700
          [&_.tiptap_td]:align-top

        "
      />
    </div>
  );
}

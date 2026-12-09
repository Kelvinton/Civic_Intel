
import { Node } from "@tiptap/core";

const ImageWithCaption = Node.create({
  name: "imageWithCaption",

  group: "block",

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: "",
      },
      caption: {
        default: "",
      },
      uploadId: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("data-upload-id"),
        renderHTML: (attributes) =>
          attributes.uploadId
            ? { "data-upload-id": attributes.uploadId }
            : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-type="image-with-caption"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
        "figure",
        {
        "data-type": "image-with-caption",
        "data-upload-id": HTMLAttributes["data-upload-id"],
        class: "article-image",
        },
        [
        "img",
        {
            src: HTMLAttributes.src,
            alt: HTMLAttributes.alt,
        },
        ],
        [
        "figcaption",
        { class: "article-image-caption" },
        HTMLAttributes.caption,
        ],
    ];
    },
});

export default ImageWithCaption;

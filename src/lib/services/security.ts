import sanitizeHtml from "sanitize-html";

export function sanitizeDiaryHtml(input: string) {
  return sanitizeHtml(input, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "blockquote",
      "ul",
      "ol",
      "li",
      "h2",
      "h3",
      "div",
      "span",
    ],
    allowedAttributes: {
      span: ["style"],
      div: ["style"],
    },
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-f]{3,8}$/i, /^rgb(a)?\([\d\s.,%]+\)$/i],
        "background-color": [
          /^#[0-9a-f]{3,8}$/i,
          /^rgb(a)?\([\d\s.,%]+\)$/i,
          /^transparent$/i,
        ],
      },
    },
    disallowedTagsMode: "discard",
  });
}

export function toPlainText(input: string) {
  return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

export function verifyCronRequest(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";

  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${secret}`;
}

export function rateLimitPlaceholder(identifier: string) {
  void identifier;
  return { allowed: true, remaining: 100 };
}

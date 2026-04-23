import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  text: string;
  baseColor?: string;
  size?: number;
}

// Lightweight Markdown renderer: headings #/##/###, **bold**, *italic*, `code`,
// fenced code blocks ```...```, bullet/numbered lists, > blockquotes, [link](url).
// React Native compatible — no DOM, no extra deps.
export function MarkdownText({ text, baseColor, size = 14 }: Props) {
  const colors = useColors();
  const fg = baseColor || colors.foreground;

  if (!text) return null;

  const blocks = splitBlocks(text);
  return (
    <View style={{ gap: 6 }}>
      {blocks.map((b, i) => renderBlock(b, i, { colors, fg, size }))}
    </View>
  );
}

type Block =
  | { type: "p"; text: string }
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; lang?: string; body: string }
  | { type: "hr" };

function splitBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    // fenced code
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const lang = fence[1] || undefined;
      i += 1;
      const buf: string[] = [];
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence
      out.push({ type: "code", lang, body: buf.join("\n") });
      continue;
    }
    // hr
    if (/^\s*(\*\s*\*\s*\*|---+|\*\*\*+|___+)\s*$/.test(line)) {
      out.push({ type: "hr" });
      i += 1;
      continue;
    }
    // heading
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      out.push({ type: "h", level: h[1].length as 1 | 2 | 3, text: h[2].trim() });
      i += 1;
      continue;
    }
    // blockquote
    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      out.push({ type: "quote", text: buf.join("\n") });
      continue;
    }
    // ul
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i += 1;
      }
      out.push({ type: "ul", items });
      continue;
    }
    // ol
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
        i += 1;
      }
      out.push({ type: "ol", items });
      continue;
    }
    // paragraph (collect until blank line or block start)
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i]) &&
      !/^#{1,3}\s/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i += 1;
    }
    out.push({ type: "p", text: buf.join(" ").replace(/\s+/g, " ").trim() });
  }
  return out;
}

function renderBlock(
  b: Block,
  key: number,
  ctx: { colors: ReturnType<typeof useColors>; fg: string; size: number }
): React.ReactNode {
  const { colors, fg, size } = ctx;
  switch (b.type) {
    case "h": {
      const fontSize = b.level === 1 ? size + 6 : b.level === 2 ? size + 3 : size + 1;
      return (
        <Text
          key={key}
          style={{
            color: fg,
            fontSize,
            lineHeight: fontSize + 4,
            fontFamily: "Inter_700Bold",
            marginTop: key === 0 ? 0 : 4,
          }}
        >
          {renderInline(b.text, { fg, size: fontSize, colors })}
        </Text>
      );
    }
    case "p":
      return (
        <Text key={key} style={{ color: fg, fontSize: size, lineHeight: size + 6 }}>
          {renderInline(b.text, { fg, size, colors })}
        </Text>
      );
    case "ul":
      return (
        <View key={key} style={{ gap: 3 }}>
          {b.items.map((it, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <Text style={{ color: colors.primary, fontSize: size, lineHeight: size + 6 }}>•</Text>
              <Text style={{ color: fg, fontSize: size, lineHeight: size + 6, flex: 1 }}>
                {renderInline(it, { fg, size, colors })}
              </Text>
            </View>
          ))}
        </View>
      );
    case "ol":
      return (
        <View key={key} style={{ gap: 3 }}>
          {b.items.map((it, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <Text
                style={{
                  color: colors.primary,
                  fontSize: size,
                  lineHeight: size + 6,
                  minWidth: 18,
                  fontFamily: "Inter_600SemiBold",
                }}
              >
                {idx + 1}.
              </Text>
              <Text style={{ color: fg, fontSize: size, lineHeight: size + 6, flex: 1 }}>
                {renderInline(it, { fg, size, colors })}
              </Text>
            </View>
          ))}
        </View>
      );
    case "quote":
      return (
        <View
          key={key}
          style={{
            borderLeftWidth: 3,
            borderLeftColor: colors.primary,
            paddingLeft: 10,
            paddingVertical: 2,
          }}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: size, lineHeight: size + 6, fontStyle: "italic" }}>
            {renderInline(b.text, { fg: colors.mutedForeground, size, colors })}
          </Text>
        </View>
      );
    case "code":
      return (
        <View
          key={key}
          style={{
            backgroundColor: "#0a0a0c",
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 10,
          }}
        >
          {b.lang ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 10, marginBottom: 4, letterSpacing: 0.6 }}>
              {b.lang.toUpperCase()}
            </Text>
          ) : null}
          <Text
            style={{
              color: "#e5e7eb",
              fontSize: size - 1,
              lineHeight: size + 4,
              fontFamily: "Courier",
            }}
          >
            {b.body}
          </Text>
        </View>
      );
    case "hr":
      return <View key={key} style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />;
  }
}

// Inline tokenizer for **bold**, *italic*, `code`, [text](url)
function renderInline(
  src: string,
  ctx: { fg: string; size: number; colors: ReturnType<typeof useColors> }
): React.ReactNode[] {
  const { fg, colors } = ctx;
  const tokens: React.ReactNode[] = [];
  let rest = src;
  let key = 0;
  // order matters: bold ** before italic *
  const patterns: { re: RegExp; render: (m: RegExpExecArray) => React.ReactNode }[] = [
    {
      re: /\*\*(.+?)\*\*/,
      render: (m) => (
        <Text key={key++} style={{ color: fg, fontFamily: "Inter_700Bold" }}>
          {m[1]}
        </Text>
      ),
    },
    {
      re: /__(.+?)__/,
      render: (m) => (
        <Text key={key++} style={{ color: fg, fontFamily: "Inter_700Bold" }}>
          {m[1]}
        </Text>
      ),
    },
    {
      re: /\*(.+?)\*/,
      render: (m) => (
        <Text key={key++} style={{ color: fg, fontStyle: "italic" }}>
          {m[1]}
        </Text>
      ),
    },
    {
      re: /_(.+?)_/,
      render: (m) => (
        <Text key={key++} style={{ color: fg, fontStyle: "italic" }}>
          {m[1]}
        </Text>
      ),
    },
    {
      re: /`([^`]+)`/,
      render: (m) => (
        <Text
          key={key++}
          style={{
            color: colors.primary,
            backgroundColor: colors.muted,
            fontFamily: "Courier",
            fontSize: ctx.size - 1,
          }}
        >
          {" "}{m[1]}{" "}
        </Text>
      ),
    },
    {
      re: /\[([^\]]+)\]\(([^)]+)\)/,
      render: (m) => (
        <Text
          key={key++}
          style={{ color: colors.primary, textDecorationLine: "underline" }}
          onPress={() => Linking.openURL(m[2]).catch(() => {})}
        >
          {m[1]}
        </Text>
      ),
    },
  ];

  while (rest.length > 0) {
    let earliest: { idx: number; m: RegExpExecArray; pat: typeof patterns[number] } | null = null;
    for (const pat of patterns) {
      const m = pat.re.exec(rest);
      if (m && (earliest === null || m.index < earliest.idx)) {
        earliest = { idx: m.index, m, pat };
      }
    }
    if (!earliest) {
      tokens.push(<Text key={key++}>{rest}</Text>);
      break;
    }
    if (earliest.idx > 0) {
      tokens.push(<Text key={key++}>{rest.slice(0, earliest.idx)}</Text>);
    }
    tokens.push(earliest.pat.render(earliest.m));
    rest = rest.slice(earliest.idx + earliest.m[0].length);
  }

  return tokens;
}

const styles = StyleSheet.create({
  bulletRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
  },
});

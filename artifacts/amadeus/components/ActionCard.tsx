import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import React, { useState } from "react";
import { Alert, Pressable, Share, Text, TextInput, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { AgentAction, ParsedAction, SendMessageAction, buildMessageUrl, summarizeAction } from "@/lib/actions";

interface Props {
  parsed: ParsedAction;
  onMarkExecuted: (id: string, result?: string) => void;
  onCancel: (id: string) => void;
}

export function ActionCard({ parsed, onMarkExecuted, onCancel }: Props) {
  const colors = useColors();
  const a = parsed.action;

  const isExternal = a.type === "send_message" || a.type === "open_url";
  const accent =
    parsed.status === "executed"
      ? "#4ade80"
      : parsed.status === "cancelled"
      ? colors.mutedForeground
      : parsed.status === "failed"
      ? colors.destructive
      : colors.primary;

  return (
    <View
      style={{
        marginTop: 6,
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderLeftWidth: 3,
        borderColor: colors.border,
        borderLeftColor: accent,
        padding: 10,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name={iconFor(a)} size={14} color={accent} />
        <Text style={{ color: accent, fontSize: 10, letterSpacing: 1, fontFamily: "Inter_700Bold" }}>
          {parsed.status.toUpperCase()} · {a.type.replace(/_/g, " ").toUpperCase()}
        </Text>
      </View>
      <Text style={{ color: colors.foreground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>
        {summarizeAction(a)}
      </Text>
      <ActionDetails action={a} colors={colors} />
      {parsed.result ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>{parsed.result}</Text>
      ) : null}

      {parsed.status === "pending" && isExternal ? (
        a.type === "send_message" ? (
          <SendMessageActions action={a} onDone={(r) => onMarkExecuted(parsed.id, r)} onCancel={() => onCancel(parsed.id)} />
        ) : a.type === "open_url" ? (
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Btn
              icon="external-link"
              label="Open"
              primary
              onPress={async () => {
                try {
                  await Linking.openURL(a.url);
                  onMarkExecuted(parsed.id, "Opened in browser");
                } catch (e: unknown) {
                  Alert.alert("Could not open", e instanceof Error ? e.message : String(e));
                }
              }}
            />
            <Btn icon="x" label="Dismiss" onPress={() => onCancel(parsed.id)} />
          </View>
        ) : null
      ) : null}
    </View>
  );
}

function ActionDetails({ action, colors }: { action: AgentAction; colors: ReturnType<typeof useColors> }) {
  if (action.type === "create_quest") {
    return (
      <View style={{ gap: 2 }}>
        {action.description ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{action.description}</Text>
        ) : null}
        {action.steps.slice(0, 6).map((s, i) => (
          <Text key={i} style={{ color: colors.mutedForeground, fontSize: 12 }}>
            {i + 1}. {s}
          </Text>
        ))}
      </View>
    );
  }
  if (action.type === "send_message") {
    return (
      <View>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginBottom: 2 }}>
          To: {action.contact || action.recipient || "(unspecified)"}
          {action.channel ? ` · ${action.channel}` : ""}
        </Text>
        {action.subject ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>Subject: {action.subject}</Text>
        ) : null}
        <View
          style={{
            marginTop: 6,
            padding: 8,
            backgroundColor: colors.muted,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: colors.foreground, fontSize: 12, lineHeight: 17 }}>{action.body}</Text>
        </View>
      </View>
    );
  }
  if (action.type === "create_task" && action.notes) {
    return <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{action.notes}</Text>;
  }
  if (action.type === "create_habit") {
    return (
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
        {action.start}–{action.end} · {(action.weekdays || [0, 1, 2, 3, 4, 5, 6]).length} days/wk
      </Text>
    );
  }
  return null;
}

function SendMessageActions({
  action,
  onDone,
  onCancel,
}: {
  action: SendMessageAction;
  onDone: (result: string) => void;
  onCancel: () => void;
}) {
  const colors = useColors();
  const [recipient, setRecipient] = useState(action.recipient || "");
  const [draft, setDraft] = useState(action.body);
  const channel = action.channel || (recipient.includes("@") ? "email" : recipient ? "whatsapp" : "share");

  const dispatch = async (forceChannel?: SendMessageAction["channel"]) => {
    const a: SendMessageAction = { ...action, recipient, body: draft, channel: forceChannel || channel };
    if (a.channel === "share") {
      try {
        await Share.share({ message: a.body, title: a.subject });
        onDone(`Shared via OS sheet${a.contact ? " — recipient: " + a.contact : ""}`);
      } catch (e: unknown) {
        Alert.alert("Share failed", e instanceof Error ? e.message : String(e));
      }
      return;
    }
    const { url, needsRecipient } = buildMessageUrl(a);
    if (needsRecipient && a.channel !== "whatsapp") {
      Alert.alert("Recipient required", "Add a phone number or email first.");
      return;
    }
    if (!url) {
      Alert.alert("Could not build link", "Check the channel and recipient.");
      return;
    }
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported && a.channel === "sms") {
        Alert.alert("SMS unavailable", "This device can't open SMS links from here.");
        return;
      }
      await Linking.openURL(url);
      onDone(`Opened ${a.channel} ${recipient ? "→ " + recipient : ""}`);
    } catch (e: unknown) {
      Alert.alert("Could not open", e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <View style={{ gap: 6 }}>
      <TextInput
        value={recipient}
        onChangeText={setRecipient}
        placeholder={
          channel === "email"
            ? "email@example.com"
            : channel === "sms" || channel === "whatsapp"
            ? "+91 phone number"
            : "recipient (any)"
        }
        placeholderTextColor={colors.mutedForeground}
        style={{
          color: colors.foreground,
          backgroundColor: colors.muted,
          borderRadius: 8,
          paddingHorizontal: 10,
          paddingVertical: 8,
          fontSize: 12,
        }}
      />
      <TextInput
        value={draft}
        onChangeText={setDraft}
        multiline
        style={{
          color: colors.foreground,
          backgroundColor: colors.muted,
          borderRadius: 8,
          paddingHorizontal: 10,
          paddingVertical: 8,
          fontSize: 12,
          minHeight: 60,
        }}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Btn icon="message-square" label="WhatsApp" primary onPress={() => dispatch("whatsapp")} />
        <Btn icon="message-circle" label="SMS" onPress={() => dispatch("sms")} />
        <Btn icon="mail" label="Email" onPress={() => dispatch("email")} />
        <Btn icon="share-2" label="Share" onPress={() => dispatch("share")} />
        <Btn
          icon="copy"
          label="Copy"
          onPress={async () => {
            await Clipboard.setStringAsync(draft);
            onDone("Copied to clipboard");
          }}
        />
        <View style={{ flex: 1 }} />
        <Btn icon="x" label="Cancel" onPress={onCancel} />
      </View>
    </View>
  );
}

function Btn({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const colors = useColors();
  const c = primary ? colors.primary : colors.mutedForeground;
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: c,
        backgroundColor: primary ? c + "22" : "transparent",
      }}
    >
      <Feather name={icon} size={11} color={c} />
      <Text style={{ color: c, fontSize: 11, fontFamily: "Inter_600SemiBold" }}>{label}</Text>
    </Pressable>
  );
}

function iconFor(a: AgentAction): keyof typeof Feather.glyphMap {
  switch (a.type) {
    case "create_task":
      return "check-square";
    case "create_quest":
      return "flag";
    case "create_habit":
      return "repeat";
    case "create_expense":
      return "trending-down";
    case "create_income":
      return "trending-up";
    case "send_message":
      return "send";
    case "open_url":
      return "external-link";
  }
}

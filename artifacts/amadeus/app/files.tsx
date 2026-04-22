import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import { Card, Empty, FieldInput, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

export default function FilesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { sendUser, memory } = useAmadeus();
  const [pasted, setPasted] = useState("");
  const [filename, setFilename] = useState("");

  const submitText = async () => {
    if (!pasted.trim()) return;
    const label = filename.trim() || "pasted text";
    await sendUser(`I'm sharing the contents of "${label}". Read it carefully and summarize the key points, then ask me one sharp follow-up.\n\n---\n${pasted.slice(0, 8000)}`);
    setPasted("");
    setFilename("");
    router.push("/");
  };

  const pickImage = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        base64: false,
        quality: 0.6,
      });
      if (r.canceled || !r.assets?.[0]) return;
      const asset = r.assets[0];
      await sendUser(
        `I just uploaded an image (${asset.fileName || "image"}, ${asset.width}x${asset.height}). I cannot transmit binary directly here yet — describe what you'd like me to look for in it and I will narrate. Otherwise, ask the right question to extract value from this asset.`
      );
      router.push("/");
    } catch (e: unknown) {
      Alert.alert("Image", e instanceof Error ? e.message : String(e));
    }
  };

  const fileMemory = memory.filter((m) => m.kind === "note");

  return (
    <>
      <Stack.Screen options={{ title: "Files & Notes" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="Files & Notes"
          subtitle="Paste PDF/TXT contents, attach images. Kurisu reads and reasons."
        />

        <Card style={{ gap: 10 }}>
          <FieldInput label="Filename / Title" value={filename} onChangeText={setFilename} placeholder="research_paper.pdf" />
          <FieldInput
            label="Paste text"
            value={pasted}
            onChangeText={setPasted}
            multiline
            style={{ minHeight: 160, textAlignVertical: "top" }}
            placeholder="Paste the contents of a PDF, txt, or any document here..."
          />
          <PrimaryButton label="Send to Kurisu" icon="send" onPress={submitText} />
        </Card>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="Pick image" icon="image" onPress={pickImage} variant="ghost" />
          </View>
        </View>

        <View style={{ marginTop: 18 }}>
          <SectionHeader title="Saved notes" />
          {fileMemory.length === 0 ? (
            <Empty title="No notes" hint="Conversations are remembered automatically." icon="file-text" />
          ) : (
            fileMemory.slice(-20).reverse().map((m) => (
              <Card key={m.id} style={{ marginBottom: 8 }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                  {new Date(m.ts).toLocaleString()}
                </Text>
                <Text style={{ color: colors.foreground, marginTop: 4 }}>{m.text}</Text>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </>
  );
}

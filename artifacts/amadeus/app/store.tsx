import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Stack } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Card, FieldInput, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

export default function StoreScreen() {
  const colors = useColors();
  const { store, addStoreItem, removeStoreItem, redeem, economy } = useAmadeus();
  const [show, setShow] = useState(false);

  return (
    <>
      <Stack.Screen options={{ title: "Reward Store" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="Reward Store"
          subtitle={`Balance: ${economy.tokens} TKN`}
          right={<PrimaryButton label="Add" icon="plus" onPress={() => setShow(true)} />}
        />
        <View style={{ gap: 10 }}>
          {store.map((item) => {
            const can = economy.tokens >= item.cost;
            return (
              <Card key={item.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
                    <Feather name="gift" size={18} color={colors.accentForeground} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{item.title}</Text>
                    {item.description ? (
                      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{item.description}</Text>
                    ) : null}
                  </View>
                  <Pressable
                    disabled={!can}
                    onPress={() => {
                      if (redeem(item.id)) {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      }
                    }}
                    style={{
                      backgroundColor: can ? colors.primary : colors.muted,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    <Text style={{ color: can ? colors.primaryForeground : colors.mutedForeground, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                      {item.cost} TKN
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => removeStoreItem(item.id)}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>

        <AddItemModal visible={show} onClose={() => setShow(false)} onSubmit={addStoreItem} />
      </ScrollView>
    </>
  );
}

function AddItemModal({
  visible, onClose, onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (r: { title: string; cost: number; description?: string }) => void;
}) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [cost, setCost] = useState("20");
  const [desc, setDesc] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), cost: Number(cost) || 10, description: desc.trim() || undefined });
    setTitle(""); setCost("20"); setDesc("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>New Reward</Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <FieldInput label="Title" value={title} onChangeText={setTitle} placeholder="What you'll buy with tokens" />
        <FieldInput label="Cost" value={cost} onChangeText={setCost} keyboardType="numeric" />
        <FieldInput label="Description" value={desc} onChangeText={setDesc} multiline />
        <PrimaryButton label="Add to store" icon="plus" onPress={submit} />
      </View>
    </Modal>
  );
}

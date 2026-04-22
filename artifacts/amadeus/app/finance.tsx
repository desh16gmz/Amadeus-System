import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Card, Empty, FieldInput, Pill, PrimaryButton, SectionHeader } from "@/components/UI";
import { useAmadeus } from "@/contexts/AmadeusContext";
import { useColors } from "@/hooks/useColors";

export default function FinanceScreen() {
  const colors = useColors();
  const { finance, addFinance, removeFinance } = useAmadeus();
  const [show, setShow] = useState(false);

  const income = finance.filter((f) => f.kind === "income").reduce((s, f) => s + f.amount, 0);
  const expense = finance.filter((f) => f.kind === "expense").reduce((s, f) => s + f.amount, 0);
  const net = income - expense;

  return (
    <>
      <Stack.Screen options={{ title: "Finance" }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <SectionHeader
          title="Finance Ledger"
          subtitle="Read-only tracking. AMADEUS cannot move funds."
          right={<PrimaryButton label="Entry" icon="plus" onPress={() => setShow(true)} />}
        />

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>INCOME</Text>
            <Text style={{ color: colors.success, fontSize: 22, fontFamily: "Inter_700Bold" }}>+{income.toFixed(2)}</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>EXPENSE</Text>
            <Text style={{ color: colors.destructive, fontSize: 22, fontFamily: "Inter_700Bold" }}>-{expense.toFixed(2)}</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>NET</Text>
            <Text style={{ color: net >= 0 ? colors.success : colors.destructive, fontSize: 22, fontFamily: "Inter_700Bold" }}>
              {net >= 0 ? "+" : ""}{net.toFixed(2)}
            </Text>
          </Card>
        </View>

        <View style={{ marginTop: 16, gap: 8 }}>
          {finance.length === 0 ? (
            <Empty title="No entries yet" hint="Tap Entry to log income from NexPlus or expenses." icon="trending-up" />
          ) : (
            finance.map((f) => (
              <Card key={f.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Feather
                    name={f.kind === "income" ? "arrow-down-right" : "arrow-up-right"}
                    size={18}
                    color={f.kind === "income" ? colors.success : colors.destructive}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
                      {f.source}
                      {f.category ? ` · ${f.category}` : ""}
                    </Text>
                    {f.note ? (
                      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{f.note}</Text>
                    ) : null}
                    <Text style={{ color: colors.mutedForeground, fontSize: 10 }}>
                      {new Date(f.ts).toLocaleString()}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: f.kind === "income" ? colors.success : colors.destructive,
                      fontFamily: "Inter_700Bold",
                    }}
                  >
                    {f.kind === "income" ? "+" : "-"}{f.amount.toFixed(2)} {f.currency}
                  </Text>
                  <Pressable onPress={() => removeFinance(f.id)}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </View>

        <NewEntry visible={show} onClose={() => setShow(false)} onSubmit={addFinance} />
      </ScrollView>
    </>
  );
}

function NewEntry({
  visible, onClose, onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (e: { amount: number; currency: string; kind: "income" | "expense"; source: string; category?: string; note?: string }) => void;
}) {
  const colors = useColors();
  const [kind, setKind] = useState<"income" | "expense">("income");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [source, setSource] = useState("NexPlus");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");

  const submit = () => {
    const a = Number(amount);
    if (!a || !source.trim()) return;
    onSubmit({ amount: a, currency, kind, source: source.trim(), category: category.trim() || undefined, note: note.trim() || undefined });
    setAmount(""); setCategory(""); setNote("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: colors.foreground, fontSize: 20, fontFamily: "Inter_700Bold" }}>New Entry</Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pill label="Income" active={kind === "income"} onPress={() => setKind("income")} />
          <Pill label="Expense" active={kind === "expense"} onPress={() => setKind("expense")} />
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 2 }}>
            <FieldInput label="Amount" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <FieldInput label="Currency" value={currency} onChangeText={setCurrency} />
          </View>
        </View>
        <FieldInput label="Source" value={source} onChangeText={setSource} placeholder="NexPlus" />
        <FieldInput label="Category" value={category} onChangeText={setCategory} placeholder="Salary, Food, Subscription..." />
        <FieldInput label="Note" value={note} onChangeText={setNote} multiline />
        <PrimaryButton label="Save entry" icon="check" onPress={submit} />
      </View>
    </Modal>
  );
}

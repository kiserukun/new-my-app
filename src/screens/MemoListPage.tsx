import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient as ExpoLinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DraggableFlatList from "react-native-draggable-flatlist";
import Toast from "react-native-toast-message";
import type { RenderItemParams } from "../types/draggableFlatList";


type Memo = { id: string; text: string };

export default function MemoListPage() {
  const navigation = useNavigation();
  const [memos, setMemos] = useState<Memo[]>([]);
  const [newMemo, setNewMemo] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [isModalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem("memos");
      if (saved) setMemos(JSON.parse(saved));
    })();
  }, []);

  const saveMemos = async (list: Memo[]) => {
    setMemos(list);
    await AsyncStorage.setItem("memos", JSON.stringify(list));
  };

  const handleAddOrEditMemo = async () => {
    if (!newMemo.trim()) return;
    let updated: Memo[];

    if (editId !== null) {
      updated = memos.map((m) =>
        m.id === editId ? { ...m, text: newMemo.trim() } : m
      );
    } else {
      updated = [...memos, { id: Date.now().toString(), text: newMemo.trim() }];
    }

    await saveMemos(updated);
    setNewMemo("");
    setEditId(null);
    setModalVisible(false);
  };

  const handleDeleteMemo = async (id: string) => {
    Alert.alert("削除確認", "この教訓を削除しますか？", [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: async () => {
          const updated = memos.filter((m) => m.id !== id);
          await saveMemos(updated);
        },
      },
    ]);
  };

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Memo>) => (
    <TouchableOpacity
      style={[
        styles.memoCard,
        isActive && { backgroundColor: "#E0F2FE" },
      ]}
      onLongPress={drag}
      delayLongPress={150}
    >
      <Text style={styles.memoText}>{item.text}</Text>

      <View style={styles.iconRow}>
        <TouchableOpacity
          onPress={() => {
            setEditId(item.id);
            setNewMemo(item.text);
            setModalVisible(true);
          }}
          style={{ marginRight: 14 }}
        >
          <Ionicons name="create-outline" size={24} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => handleDeleteMemo(item.id)}>
          <Ionicons name="trash-outline" size={24} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <ExpoLinearGradient colors={["#DCEFFF", "#FFFFFF"]} style={styles.container}>

      {/* 🔹 ゆったりヘッダー */}
      <View style={styles.headerCard}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={30} color="#1E3A8A" />
        </TouchableOpacity>

        <Text style={styles.title}>教訓ノート</Text>

        <View style={{ width: 30 }} />
      </View>

      {/* 🔹 余裕のある説明文 */}
      <Text style={styles.subtitle}>
        過去の気づきを記録して{"\n"}未来の自分に活かそう
      </Text>

      {/* 🔹 メモリスト */}
      {memos.length === 0 ? (
        <Text style={styles.emptyText}>
          まだ教訓がありません。{"\n"}右下の「＋」から追加できます。
        </Text>
      ) : (
        <DraggableFlatList
          data={memos}
          keyExtractor={(item: any) => item.id}
          renderItem={renderItem}
          onDragEnd={({ data }: any) => saveMemos(data)}
          contentContainerStyle={{ paddingBottom: 240 }}
        />
      )}

      {/* 🔹 追加ボタン（大きめ・ゆったり） */}
      <ExpoLinearGradient colors={["#60A5FA", "#3B82F6"]} style={styles.addButton}>
        <TouchableOpacity
          onPress={() => {
            setEditId(null);
            setNewMemo("");
            setModalVisible(true);
          }}
        >
          <Ionicons name="add" size={36} color="#fff" />
        </TouchableOpacity>
      </ExpoLinearGradient>

      {/* 🔹 モーダル */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setModalVisible(false);
          setNewMemo("");
          setEditId(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {editId ? "教訓を編集" : "新しい教訓を追加"}
            </Text>

            <TextInput
              placeholder="例：焦って確認不足 → 次はゆっくり確認！"
              value={newMemo}
              onChangeText={setNewMemo}
              multiline
              style={styles.modalInput}
              autoFocus
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#3B82F6" }]}
                onPress={handleAddOrEditMemo}
              >
                <Text style={styles.modalButtonText}>
                  {editId ? "更新" : "追加"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#E5E7EB" }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.modalButtonText, { color: "#475569" }]}>
                  キャンセル
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Toast />
    </ExpoLinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 40, // ←かなりゆったり
  },

  headerCard: {
    backgroundColor: "#FFFFFFDD",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    marginBottom: 26, // ←下に余裕
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1E3A8A",
  },

  subtitle: {
    textAlign: "center",
    color: "#475569",
    fontSize: 16,
    marginBottom: 26, // ←広め
    lineHeight: 24,
  },

  memoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 16, // ←高さアップ
    paddingHorizontal: 18,
    marginBottom: 14, // ←カード同士の距離アップ
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    flexDirection: "row",
    alignItems: "center",
  },

  memoText: {
    fontSize: 17,
    color: "#1E293B",
    flex: 1,
    marginRight: 12,
  },

  iconRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  emptyText: {
    textAlign: "center",
    color: "#94A3B8",
    marginTop: 70,
    fontSize: 16,
    lineHeight: 24,
  },

  addButton: {
    position: "absolute",
    bottom: 42, // ←上に上げた
    right: 32,
    borderRadius: 36,
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 24,
    width: "85%",
    alignItems: "center",
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 14,
  },

  modalInput: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    width: "100%",
    padding: 12,
    marginBottom: 18,
    fontSize: 16,
    minHeight: 90,
    textAlignVertical: "top",
  },

  modalButtonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    gap: 8,
  },

  modalButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },

  modalButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});

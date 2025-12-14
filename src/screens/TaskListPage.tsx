// TaskListPage.tsx（ゆったり余白リメイク版）

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { LinearGradient as ExpoLinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DraggableFlatList from "react-native-draggable-flatlist";
import type { RenderItemParams } from "../types/draggableFlatList";


type Task = { id: string; text: string; completed: boolean };
type Group = { id: string; name: string; tasks: Task[] };
type RouteParams = { TaskListPage: { id: string } };

const STORAGE_KEY = "groups";
const STATS_KEY = "stats";
const DATE_KEY = "lastOpenedDate";

export default function TaskListPage() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, "TaskListPage">>();
  const { id } = route.params;

  const [groups, setGroups] = useState<Group[]>([]);
  const [group, setGroup] = useState<Group | null>(null);
  const [newTask, setNewTask] = useState("");
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const init = async () => {
      const today = new Date().toISOString().slice(0, 10);
      const lastOpened = await AsyncStorage.getItem(DATE_KEY);

      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      let parsed: Group[] = stored ? JSON.parse(stored) : [];

      // 日付が変わったら全タスク未完了に戻す
      if (lastOpened !== today) {
        parsed = parsed.map((g) => ({
          ...g,
          tasks: g.tasks.map((t) => ({ ...t, completed: false })),
        }));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        await AsyncStorage.setItem(DATE_KEY, today);
      }

      setGroups(parsed);
      setGroup(parsed.find((g) => g.id === id) || null);
    };
    init();
  }, [id]);

  const updateGroupData = async (newGroups: Group[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newGroups));
    setGroups(newGroups);
    setGroup(newGroups.find((g) => g.id === id) || null);
  };

  const handleToggle = async (taskId: string) => {
    if (!group) return;

    const updatedGroups = groups.map((g) =>
      g.id === id
        ? {
          ...g,
          tasks: g.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t
          ),
        }
        : g
    );

    await updateGroupData(updatedGroups);

    // 完了 → カウントアップ
    const toggledTask = group.tasks.find((t) => t.id === taskId);
    if (toggledTask && !toggledTask.completed) {
      const today = new Date().toISOString().slice(0, 10);
      const statsRaw = await AsyncStorage.getItem(STATS_KEY);
      const stats = statsRaw ? JSON.parse(statsRaw) : {};
      stats[today] = (stats[today] || 0) + 1;
      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
    }
  };

  const handleAddOrEditTask = async () => {
    if (!newTask.trim() || !group) return;

    let newGroups: Group[];

    if (editTaskId) {
      newGroups = groups.map((g) =>
        g.id === id
          ? {
            ...g,
            tasks: g.tasks.map((t) =>
              t.id === editTaskId ? { ...t, text: newTask.trim() } : t
            ),
          }
          : g
      );
    } else {
      newGroups = groups.map((g) =>
        g.id === id
          ? {
            ...g,
            tasks: [
              ...g.tasks,
              { id: Date.now().toString(), text: newTask.trim(), completed: false },
            ],
          }
          : g
      );
    }

    await updateGroupData(newGroups);
    setNewTask("");
    setEditTaskId(null);
    setModalVisible(false);
  };

  const handleDeleteTask = (taskId: string) => {
    if (!group) return;

    Alert.alert("削除確認", "このタスクを削除しますか？", [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: async () => {
          const newGroups = groups.map((g) =>
            g.id === id ? { ...g, tasks: g.tasks.filter((t) => t.id !== taskId) } : g
          );
          await updateGroupData(newGroups);
        },
      },
    ]);
  };

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Task>) => (
    <TouchableOpacity
      style={[
        styles.taskCard,
        item.completed && styles.taskCompleted,
        isActive && { backgroundColor: "#E0F2FE" },
      ]}
      onPress={() => handleToggle(item.id)}
      onLongPress={drag}
      delayLongPress={150}
    >
      <View style={styles.taskRow}>
        <Ionicons
          name={item.completed ? "checkmark-circle" : "ellipse-outline"}
          size={28}
          color={item.completed ? "#3B82F6" : "#94A3B8"}
          style={{ marginRight: 12 }}
        />

        <Text
          style={[styles.taskText, item.completed && styles.taskTextDone]}
          numberOfLines={2}
        >
          {item.text}
        </Text>

        <View style={{ flexDirection: "row", marginLeft: "auto" }}>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              setEditTaskId(item.id);
              setNewTask(item.text);
              setModalVisible(true);
            }}
            style={{ marginRight: 14 }}
          >
            <Ionicons name="create-outline" size={22} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              handleDeleteTask(item.id);
            }}
          >
            <Ionicons name="trash-outline" size={22} color="#CBD5E1" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!group)
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ marginTop: 40, textAlign: "center" }}>リストが見つかりません。</Text>
      </SafeAreaView>
    );

  const completed = group.tasks.filter((t) => t.completed).length;
  const total = group.tasks.length;
  const ratio = total > 0 ? completed / total : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ExpoLinearGradient colors={["#DCEFFF", "#FFFFFF"]} style={{ flex: 1 }}>

        {/* ゆったりヘッダー */}
        <View style={styles.headerCard}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={30} color="#1E3A8A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{group.name}</Text>
          <View style={{ width: 30 }} />
        </View>

        {/* ゆったり進捗カード */}
        <View style={styles.progressCard}>
          <Text style={styles.counterLabel}>今日の達成</Text>
          <Text style={styles.counterValue}>{completed} / {total}</Text>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${ratio * 100}%` }]} />
          </View>
        </View>

        {/* タスクリスト */}
        <DraggableFlatList
          data={group.tasks}
          keyExtractor={(item: any) => item.id}
          renderItem={renderItem}
          onDragEnd={({ data }: any) => {
            const newGroups = groups.map((g) =>
              g.id === id ? { ...g, tasks: data } : g
            );
            updateGroupData(newGroups);
          }}
          contentContainerStyle={{ paddingBottom: 260 }}
        />

        {/* 追加ボタン */}
        <ExpoLinearGradient colors={["#60A5FA", "#3B82F6"]} style={styles.addButton}>
          <TouchableOpacity
            onPress={() => {
              setEditTaskId(null);
              setNewTask("");
              setModalVisible(true);
            }}
          >
            <Ionicons name="add" size={38} color="#fff" />
          </TouchableOpacity>
        </ExpoLinearGradient>

        {/* モーダル */}
        <Modal visible={modalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>
                {editTaskId ? "タスクを編集" : "新しいタスクを追加"}
              </Text>
              <TextInput
                placeholder="やることを入力..."
                value={newTask}
                onChangeText={setNewTask}
                style={styles.modalInput}
                autoFocus
              />
              <View style={styles.modalButtonRow}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: "#3B82F6" }]}
                  onPress={handleAddOrEditTask}
                >
                  <Text style={styles.modalButtonText}>
                    {editTaskId ? "更新" : "追加"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: "#E2E8F0" }]}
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
      </ExpoLinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 18, // ← SafeArea上のゆとり
  },

  // ヘッダー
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
    marginBottom: 24, // ←下のカードとの距離を広げた
  },
  headerTitle: {
    color: "#1E3A8A",
    fontSize: 22,
    fontWeight: "700",
  },

  // 進捗カード
  progressCard: {
    backgroundColor: "#FFFFFFEE",
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 22,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  counterLabel: {
    fontSize: 16,
    color: "#3B82F6",
    fontWeight: "600",
    marginBottom: 6,
  },
  counterValue: {
    fontSize: 30,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 12,
    textAlign: "center",
  },
  progressBarBackground: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#3B82F6",
  },

  // タスクカード
  taskCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 18, // ←高さUP
    paddingHorizontal: 18,
    marginBottom: 14, // ←余白広め
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  taskCompleted: {
    backgroundColor: "#EFF6FF",
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  taskText: {
    fontSize: 17,
    color: "#1E293B",
    flexShrink: 1,
  },
  taskTextDone: {
    textDecorationLine: "line-through",
    color: "#94A3B8",
  },

  // FAB
  addButton: {
    position: "absolute",
    bottom: 40, // ← 下の余白を多めに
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

  // モーダル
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
  },
  modalButtonRow: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

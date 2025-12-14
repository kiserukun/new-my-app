import AsyncStorage from "@react-native-async-storage/async-storage";

export type Task = {
  id: string;
  text: string;
  completed: boolean;
};

export type Group = {
  id: string;
  name: string;
  tasks: Task[];
};

const STORAGE_KEY = "groups";

/**
 * JSON.parse が絶対に落ちない安全読み込み
 */
async function safeJSONParse<T>(key: string, fallback: T): Promise<T> {
  try {
    const stored = await AsyncStorage.getItem(key);

    // null, "", "undefined", undefined → fallback
    if (!stored || stored === "undefined") return fallback;

    const parsed = JSON.parse(stored);

    if (!parsed) return fallback;

    return parsed as T;
  } catch (e) {
    console.log(`❗ JSON parse error at ${key}`, e);
    return fallback;
  }
}

export const loadGroups = async (): Promise<Group[]> => {
  return await safeJSONParse<Group[]>(STORAGE_KEY, []);
};

export const saveGroups = async (groups: Group[]) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
};

export const addGroup = async (name: string) => {
  const groups = await loadGroups();
  const newGroup: Group = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    name,
    tasks: [],
  };
  const updated = [...groups, newGroup];
  await saveGroups(updated);
  return newGroup;
};

export const deleteGroup = async (id: string) => {
  const groups = await loadGroups();
  const updated = groups.filter((g) => g.id !== id);
  await saveGroups(updated);
};

export const updateGroupName = async (id: string, newName: string) => {
  const groups = await loadGroups();
  const updated = groups.map((g) =>
    g.id === id ? { ...g, name: newName } : g
  );
  await saveGroups(updated);
};

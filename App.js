import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView,
  ScrollView, Share, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tsakhs-data';
const NAMES = { out: 'Ծախս', in: 'Եկամուտ', owed: 'Ինձ են պարտք', owe: 'Ես եմ պարտք' };
const CATS = ['Սնունդ', 'Տրանսպորտ', 'Կոմունալ', 'Առողջություն', 'Խանութ', 'Աշխատավարձ', 'Այլ'];
const TABS = [['home', '🏠', 'Գլխավոր'], ['debts', '🤝', 'Պարտքեր'], ['stats', '📊', 'Գրաֆիկ'], ['settings', '⚙️', 'Կարգեր']];
const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ֏';
const isDebt = x => x.type === 'owe' || x.type === 'owed';
const sum = (list, type) => list.filter(x => x.type === type && !x.done).reduce((a, x) => a + x.amount, 0);

function FadeIn({ children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }).start(); }, []);
  const y = v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  return <Animated.View style={{ opacity: v, transform: [{ translateY: y }] }}>{children}</Animated.View>;
}

export default function App() {
  const c = useColorScheme() === 'dark'
    ? { bg: '#0d1211', card: '#18201e', ink: '#eaf1ee', mute: '#91a39b', line: '#29342f', good: '#2fbf8f', bad: '#f47c72' }
    : { bg: '#f2f5f4', card: '#fff', ink: '#13201b', mute: '#6a7a73', line: '#dfe7e3', good: '#0f8a63', bad: '#c0392f' };
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('home');
  const [query, setQuery] = useState('');
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(s => setData(s ? JSON.parse(s) : { name: '', items: [] }))
      .catch(() => Alert.alert('Սխալ', 'Տվյալները չհաջողվեց կարդալ։ Փակեք և նորից բացեք ծրագիրը։'));
  }, []);

  const update = next => {
    setData(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => Alert.alert('Սխալ', 'Չհաջողվեց պահպանել'));
  };
  if (!data) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  const text = { color: c.ink, fontSize: 16 };
  const mute = { color: c.mute, fontSize: 14 };
  const card = [s.card, { backgroundColor: c.card, borderColor: c.line }];
  const input = [s.input, { color: c.ink, borderColor: c.line, backgroundColor: c.card }];

  const Btn = ({ title, onPress, on }) => (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [s.btn, { borderColor: c.line, backgroundColor: on ? c.good : c.card, transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
      <Text style={{ color: on ? '#fff' : c.ink, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );

  if (!data.name) return (
    <SafeAreaView style={[s.fill, { backgroundColor: c.bg }]}>
      <View style={s.pad}>
        <Text style={[text, s.title]}>💰 Ծախս ու Պարտք</Text>
        <TextInput style={input} placeholder="Ձեր անունը" placeholderTextColor={c.mute} value={name} onChangeText={setName} />
        <Btn on title="Սկսել" onPress={() => name.trim() && update({ ...data, name: name.trim() })} />
      </View>
    </SafeAreaView>
  );

  const save = () => {
    const amount = Number(String(edit.amount).replace(',', '.'));
    if (!(amount > 0 && Number.isFinite(amount))) return Alert.alert('Գրեք գումարը');
    const item = { ...edit, amount, note: edit.note.trim() || edit.cat,
      id: edit.id || Date.now(), date: edit.date || new Date().toLocaleDateString('hy-AM') };
    update({ ...data, items: edit.id ? data.items.map(x => x.id === item.id ? item : x) : [item, ...data.items] });
    setEdit(null);
  };
  const remove = item => Alert.alert('Ջնջե՞լ', item.note, [
    { text: 'Ոչ', style: 'cancel' },
    { text: 'Ջնջել', style: 'destructive', onPress: () => update({ ...data, items: data.items.filter(x => x.id !== item.id) }) },
  ]);

  const debts = tab === 'debts';
  const mine = data.items.filter(x => isDebt(x) === debts);
  const a = sum(mine, debts ? 'owed' : 'in'), b = sum(mine, debts ? 'owe' : 'out');
  const found = mine.filter(x => x.note.toLowerCase().includes(query.toLowerCase()));
  const spent = sum(data.items, 'out');

  return (
    <SafeAreaView style={[s.fill, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn key={tab}>
          {(tab === 'home' || debts) && <>
            <View style={[s.card, { backgroundColor: '#0b6e5f', borderWidth: 0 }]}>
              <Text style={s.white}>{debts ? 'Պարտքերի հաշվեկշիռ' : 'Բարև, ' + data.name + '։ Մնացորդ՝'}</Text>
              <Text style={[s.white, s.big]}>{money(a - b)}</Text>
              <Text style={s.white}>{(debts ? 'Ինձ՝ ' : 'Եկամուտ՝ ') + money(a) + '   ' + (debts ? 'Ես՝ ' : 'Ծախս՝ ') + money(b)}</Text>
            </View>
            <TextInput style={input} placeholder="🔍 Որոնել" placeholderTextColor={c.mute} value={query} onChangeText={setQuery} />
            {!found.length && <Text style={[mute, s.gap]}>Դեռ գրառում չկա։ Սեղմեք +</Text>}
            {found.map(x => {
              const good = x.type === 'in' || x.type === 'owed';
              return <FadeIn key={x.id}><View style={[card, x.done && { opacity: 0.5 }]}>
                <View style={s.between}>
                  <Text style={[text, s.shrink]}>{x.note}</Text>
                  <Text style={{ color: good ? c.good : c.bad, fontWeight: '700' }}>{(good ? '+' : '−') + money(x.amount)}</Text>
                </View>
                <Text style={mute}>{NAMES[x.type] + ' · ' + x.cat + ' · ' + x.date}</Text>
                <View style={s.chips}>
                  {isDebt(x) && <Btn title={x.done ? '↺ Բացել' : '✓ Վերադարձված'} onPress={() => update({ ...data, items: data.items.map(y => y.id === x.id ? { ...y, done: !y.done } : y) })} />}
                  <Btn title="✎ Խմբագրել" onPress={() => setEdit({ ...x, amount: String(x.amount) })} />
                  <Btn title="🗑 Ջնջել" onPress={() => remove(x)} />
                </View>
              </View></FadeIn>;
            })}
          </>}
          {tab === 'stats' && <>
            <Text style={[text, s.title]}>Ծախսերն ըստ կատեգորիաների</Text>
            {!spent && <Text style={mute}>Ավելացրեք ծախս՝ գրաֆիկը տեսնելու համար</Text>}
            {CATS.map(cat => {
              const v = sum(data.items.filter(x => x.cat === cat), 'out');
              return !!v && <View key={cat} style={card}>
                <View style={s.between}><Text style={text}>{cat}</Text><Text style={text}>{money(v)}</Text></View>
                <View style={[s.bar, { width: (v / spent * 100) + '%', backgroundColor: c.good }]} />
              </View>;
            })}
          </>}
          {tab === 'settings' && <>
            <Text style={[text, s.title]}>{data.name}</Text>
            <Btn title="📤 Արտահանել տվյալները" onPress={() => Share.share({ message: data.items.map(x => [NAMES[x.type], x.amount, x.note, x.date].join(' · ')).join('\n') || 'Գրառում չկա' })} />
            <View style={s.gap} />
            <Btn title="✎ Փոխել անունը" onPress={() => { setName(data.name); update({ ...data, name: '' }); }} />
            <Text style={[mute, s.gap]}>Տվյալները պահվում են միայն այս հեռախոսում։</Text>
          </>}
        </FadeIn>
      </ScrollView>

      {(tab === 'home' || debts) && <Pressable accessibilityLabel="Ավելացնել" style={[s.fab, { backgroundColor: c.good }]}
        onPress={() => setEdit({ type: debts ? 'owed' : 'out', cat: 'Այլ', amount: '', note: '' })}>
        <Text style={s.plus}>+</Text>
      </Pressable>}

      <View style={[s.tabs, { backgroundColor: c.card, borderColor: c.line }]}>
        {TABS.map(([k, icon, label]) => <Pressable key={k} style={s.tab} onPress={() => { setTab(k); setQuery(''); }}>
          <Text style={s.icon}>{icon}</Text>
          <Text style={{ color: tab === k ? c.good : c.mute, fontSize: 12 }}>{label}</Text>
        </Pressable>)}
      </View>

      <Modal visible={!!edit} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEdit(null)}>
        {edit && <KeyboardAvoidingView style={[s.fill, { backgroundColor: c.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
            <View style={s.chips}>{Object.keys(NAMES).map(k => <Btn key={k} title={NAMES[k]} on={edit.type === k} onPress={() => setEdit({ ...edit, type: k })} />)}</View>
            <TextInput style={input} keyboardType="decimal-pad" placeholder="Գումար (֏)" placeholderTextColor={c.mute} value={edit.amount} onChangeText={amount => setEdit({ ...edit, amount })} />
            <View style={s.chips}>{[500, 1000, 5000, 10000].map(n => <Btn key={n} title={'+' + n} onPress={() => setEdit({ ...edit, amount: String((Number(edit.amount) || 0) + n) })} />)}</View>
            <TextInput style={input} maxLength={60} placeholder="Նշում կամ անուն" placeholderTextColor={c.mute} value={edit.note} onChangeText={note => setEdit({ ...edit, note })} />
            <View style={s.chips}>{CATS.map(cat => <Btn key={cat} title={cat} on={edit.cat === cat} onPress={() => setEdit({ ...edit, cat })} />)}</View>
            <View style={s.gap} />
            <Btn on title="Պահպանել" onPress={save} />
            <View style={s.gap} />
            <Btn title="Փակել" onPress={() => setEdit(null)} />
          </ScrollView>
        </KeyboardAvoidingView>}
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 }, pad: { padding: 16, paddingBottom: 100 }, gap: { marginTop: 12 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 12 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, marginTop: 10 },
  white: { color: '#fff' }, big: { fontSize: 34, fontWeight: '800', marginVertical: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, marginTop: 10, marginBottom: 6 },
  btn: { borderWidth: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  shrink: { flexShrink: 1 }, bar: { height: 10, borderRadius: 5, marginTop: 8 },
  fab: { position: 'absolute', right: 20, bottom: 110, width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  plus: { color: '#fff', fontSize: 32 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 8 }, tab: { flex: 1, alignItems: 'center' }, icon: { fontSize: 20 },
});

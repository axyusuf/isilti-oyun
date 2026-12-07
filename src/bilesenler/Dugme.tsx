import { Pressable, StyleSheet, Text } from "react-native";

type Props = { yazi: string; renk: string; yaziRengi?: string; onPress: () => void; buyuk?: boolean };

export function Dugme({ yazi, renk, yaziRengi = "#18200a", onPress, buyuk }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [stil.dugme, buyuk && stil.buyuk, { backgroundColor: renk, transform: [{ scale: pressed ? 0.95 : 1 }], shadowColor: renk }]}
    >
      <Text style={[stil.yazi, buyuk && stil.buyukYazi, { color: yaziRengi }]}>{yazi}</Text>
    </Pressable>
  );
}

const stil = StyleSheet.create({
  dugme: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 22,
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  buyuk: { paddingVertical: 18, elevation: 10 },
  yazi: { fontSize: 17, fontWeight: "800" },
  buyukYazi: { fontSize: 22, fontWeight: "900", letterSpacing: 2 },
});

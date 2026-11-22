import React from "react";
import { Platform, Pressable, StyleProp, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Multi-touch friendly tap target: on phones raw touch events let both players
// tap at the same time; the web preview falls back to Pressable (mouse).
export function TapZone({
  onTap,
  style,
  children,
  testID,
  disabled,
}: {
  onTap: () => void;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID: string;
  disabled?: boolean;
}) {
  if (Platform.OS === "web") {
    return (
      <Pressable testID={testID} disabled={disabled} delayPressIn={0} onPressIn={onTap} style={style}>
        {children}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={style} onTouchStart={() => !disabled && onTap()}>
      {children}
    </View>
  );
}

// One player's half of the split screen. Player 2 sits on the top half and is
// rotated 180° so the UI faces the person on the opposite side of the phone.
export function Half({ player, style, children, testID }: { player: 1 | 2; style?: StyleProp<ViewStyle>; children?: React.ReactNode; testID?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      testID={testID}
      style={[
        { flex: 1, paddingBottom: player === 2 ? insets.top : insets.bottom },
        player === 2 && { transform: [{ rotate: "180deg" }] },
        style,
      ]}
    >
      {children}
    </View>
  );
}

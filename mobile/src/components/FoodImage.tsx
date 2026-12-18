import { Image, Text, View } from 'react-native';


export function FoodImage({ emoji, imageUrl, size = 90 }: { emoji: string; imageUrl: string | null; size?: number }) {
  if (imageUrl) {
    return <Image source={{ uri: imageUrl }} style={{ width: size, height: size, borderRadius: 16 }} resizeMode="cover" />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: 16 }} className="items-center justify-center bg-primary-soft">
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}
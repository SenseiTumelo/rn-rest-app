import { Pressable, Text, View } from 'react-native';
import { money } from '@/lib/format';
import { ItemOption } from '@/types';

export type Selection = { optionIds: number[]; removedIds: number[] };

type Props = {
  options: ItemOption[];
  value: Selection;
  onChange: (next: Selection) => void;
};

const MAX_SIDES = 2;

function Row({ label, price, selected, onPress, round }: { label: string; price?: string; selected: boolean; onPress: () => void; round?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: selected }}
      className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${selected ? 'border-primary bg-primary-soft' : 'border-line bg-white'}`}>
      <View className="flex-row items-center gap-3">
        <View className={`h-5 w-5 items-center justify-center border-2 ${round ? 'rounded-full' : 'rounded-md'} ${selected ? 'border-primary bg-primary' : 'border-muted'}`}>
          {selected ? <Text className="text-[11px] font-bold leading-3 text-white">✓</Text> : null}
        </View>
        <Text className="text-[15px] text-ink">{label}</Text>
      </View>
      {price ? <Text className="text-[13px] font-semibold text-muted">{price}</Text> : null}
    </Pressable>
  );
}

// Lets the customer choose sides (max 2, included in the price), drinks and extras (add-ons),
// and untick ingredients they do not want. Used by the item page and the cart "edit extras" page.
export function OptionsPicker({ options, value, onChange }: Props) {
  const of = (kind: ItemOption['kind']) => options.filter((o) => o.kind === kind);
  const sides = of('side'), drinks = of('drink'), extras = of('extra'), ingredients = of('ingredient');

  const toggleOption = (o: ItemOption) => {
    const has = value.optionIds.includes(o.id);
    if (!has && o.kind === 'side' && value.optionIds.filter((id) => sides.some((s) => s.id === id)).length >= MAX_SIDES) return;
    onChange({ ...value, optionIds: has ? value.optionIds.filter((id) => id !== o.id) : [...value.optionIds, o.id] });
  };
  const toggleIngredient = (o: ItemOption) => {
    const removed = value.removedIds.includes(o.id);
    onChange({ ...value, removedIds: removed ? value.removedIds.filter((id) => id !== o.id) : [...value.removedIds, o.id] });
  };
  const sidesChosen = value.optionIds.filter((id) => sides.some((s) => s.id === id)).length;

  const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base font-bold text-ink">{title}</Text>
        {hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
      </View>
      {children}
    </View>
  );

  return (
    <View className="gap-5">
      {sides.length > 0 && (
        <Section title="Choose your sides" hint={`Pick up to ${MAX_SIDES} · included (${sidesChosen}/${MAX_SIDES})`}>
          {sides.map((o) => (
            <Row key={o.id} label={o.name} price="Included" round selected={value.optionIds.includes(o.id)} onPress={() => toggleOption(o)} />
          ))}
        </Section>
      )}
      {drinks.length > 0 && (
        <Section title="Add a drink" hint="Optional">
          {drinks.map((o) => (
            <Row key={o.id} label={o.name} price={`+ ${money(o.price)}`} selected={value.optionIds.includes(o.id)} onPress={() => toggleOption(o)} />
          ))}
        </Section>
      )}
      {extras.length > 0 && (
        <Section title="Extras" hint="Optional">
          {extras.map((o) => (
            <Row key={o.id} label={o.name} price={`+ ${money(o.price)}`} selected={value.optionIds.includes(o.id)} onPress={() => toggleOption(o)} />
          ))}
        </Section>
      )}
      {ingredients.length > 0 && (
        <Section title="Ingredients" hint="Untick to remove">
          {ingredients.map((o) => (
            <Row key={o.id} label={o.name} selected={!value.removedIds.includes(o.id)} onPress={() => toggleIngredient(o)} />
          ))}
        </Section>
      )}
    </View>
  );
}
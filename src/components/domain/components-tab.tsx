import CodeBlock from '@/components/shared/code-block';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

export default function ComponentsTab() {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Component Templates</h2>
      <p className="text-muted-foreground mb-6">Here are some basic component templates to get you started.</p>
      
      <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
        <AccordionItem value="item-1">
          <AccordionTrigger>Themed Components</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">Create reusable components that adapt to your theme. Place this in `components/Themed.tsx`.</p>
            <CodeBlock
              code={`
import { Text as DefaultText, View as DefaultView } from 'react-native';
import { useTheme } from '../hooks/useTheme';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const { colors } = useTheme();

  return <DefaultText style={[{ color: colors.text }, style]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const { colors } = useTheme();

  return <DefaultView style={[{ backgroundColor: colors.background }, style]} {...otherProps} />;
}
              `}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>Header Component</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">A simple, reusable header component. Place this in `components/Header.tsx`.</p>
            <CodeBlock
              code={`
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Header({ title }: { title: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.card, paddingTop: insets.top }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc', // or use theme color
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
              `}
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

import CodeBlock from '@/components/shared/code-block';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

export default function ThemingTab() {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Theming Support</h2>
      <p className="text-muted-foreground mb-6">Implement a simple theming system (light/dark mode) using React Context.</p>

      <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
        <AccordionItem value="item-1">
          <AccordionTrigger>1. Define Colors</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">Create a file `constants/Colors.ts` to define your color palettes.</p>
            <CodeBlock
              code={`
const tintColorLight = '#2f95dc';
const tintColorDark = '#fff';

export default {
  light: {
    text: '#000',
    background: '#fff',
    tint: tintColorLight,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorLight,
    card: '#f8f8f8',
    border: '#eee',
  },
  dark: {
    text: '#fff',
    background: '#000',
    tint: tintColorDark,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorDark,
    card: '#121212',
    border: '#272727',
  },
};
              `}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>2. Create Theme Hook</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">Create a custom hook `hooks/useTheme.ts` to easily access theme properties.</p>
            <CodeBlock
              code={`
import { createContext, useContext, useState, useEffect } from 'react';
import { Appearance } from 'react-native';
import Colors from '../constants/Colors';

type Theme = 'light' | 'dark';

export const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
  colors: typeof Colors.light | typeof Colors.dark;
}>({
  theme: 'light',
  setTheme: () => {},
  colors: Colors.light,
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const colorScheme = Appearance.getColorScheme();
  const [theme, setTheme] = useState<Theme>(colorScheme || 'light');

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setTheme(colorScheme || 'light');
    });
    return () => subscription.remove();
  }, []);

  const themeColors = Colors[theme];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, colors: themeColors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
              `}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>3. Wrap Your App</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">In your main `App.tsx` file, wrap your application with the `ThemeProvider`.</p>
            <CodeBlock
              code={`
import { ThemeProvider } from './hooks/useTheme';
import Navigation from './navigation/Navigation'; // Assuming your nav is here

export default function App() {
  return (
    <ThemeProvider>
      <Navigation />
    </ThemeProvider>
  );
}
              `}
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

import CodeBlock from '@/components/shared/code-block';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

export default function NavigationTab() {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Navigation Setup</h2>
      <p className="text-muted-foreground mb-6">Configure basic navigation using React Navigation with a few example routes.</p>
      
      <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
        <AccordionItem value="item-1">
          <AccordionTrigger>1. Install Dependencies</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">First, make sure you've selected the necessary navigation libraries in the 'Dependencies' tab. You'll need:</p>
            <ul className="list-disc pl-5 mb-2 font-mono text-sm">
              <li>@react-navigation/native</li>
              <li>react-native-screens</li>
              <li>react-native-safe-area-context</li>
              <li>@react-navigation/native-stack</li>
            </ul>
            <p className="text-sm text-muted-foreground">Copy the install command from the final step.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>2. Create Screens</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">Create a `screens` directory with some example screens.</p>
            <h4 className="font-medium mb-2">screens/HomeScreen.tsx</h4>
            <CodeBlock
              code={`
import { View, Text, Button, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export default function HomeScreen({ navigation }: any) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.text, { color: colors.text }]}>Home Screen</Text>
      <Button
        title="Go to Details"
        onPress={() => navigation.navigate('Details')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 20 },
});
              `}
            />
            <h4 className="font-medium mb-2 mt-4">screens/DetailsScreen.tsx</h4>
            <CodeBlock
              code={`
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export default function DetailsScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.text, { color: colors.text }]}>Details Screen</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 20 },
});
              `}
            />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>3. Create Navigator</AccordionTrigger>
          <AccordionContent>
            <p className="mb-2 text-sm text-muted-foreground">Set up the navigation container and stack in `navigation/index.tsx`.</p>
            <CodeBlock
              code={`
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import DetailsScreen from '../screens/DetailsScreen';
import { useTheme } from '../hooks/useTheme';

const Stack = createNativeStackNavigator();

export default function Navigation() {
  const { theme } = useTheme();
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: theme === 'dark' ? '#121212' : '#f8f8f8',
          },
          headerTintColor: theme === 'dark' ? '#fff' : '#000',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Details" component={DetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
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

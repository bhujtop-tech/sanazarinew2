import CodeBlock from '@/components/shared/code-block';
import { Button } from '@/components/ui/button';

interface FinalStepsTabProps {
  projectName: string;
  dependencies: string[];
}

export default function FinalStepsTab({ projectName, dependencies }: FinalStepsTabProps) {
  const createProjectCommand = `npx create-expo-app ${projectName}`;
  const installDependenciesCommand = `cd ${projectName} && npx expo install ${dependencies.join(' ')}`;
  const gitIgnoreContent = `
# Expo
.expo/
dist/
app.json.BAK
*.jks
*.p8
*.p12
*.key
*.mobileprovision
*.orig
web-build/

# Dependency directories
node_modules/

# Temporary files
*.log
*.lock
*.restyle
.DS_Store

# Misc
.env
.env.*
!.env.example
  `;
  const runCommands = `git init && git add . && git commit -m "Initial commit" && npx expo start`;

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">You're All Set!</h2>
      <p className="text-muted-foreground mb-6">Follow these final steps to get your project up and running.</p>

      <div className="space-y-6">
        <div>
          <h3 className="font-medium text-lg mb-2">1. Create Your Expo Project</h3>
          <p className="text-sm text-muted-foreground mb-2">Run this command in your terminal to create a new Expo app.</p>
          <CodeBlock code={createProjectCommand} language="bash" />
        </div>

        <div>
          <h3 className="font-medium text-lg mb-2">2. Install Dependencies</h3>
          <p className="text-sm text-muted-foreground mb-2">Navigate into your new project directory and install the selected dependencies.</p>
          <CodeBlock code={installDependenciesCommand} language="bash" />
        </div>

        <div>
          <h3 className="font-medium text-lg mb-2">3. Add Component &amp; Hook Files</h3>
          <p className="text-sm text-muted-foreground mb-2">Manually create the files from the 'Components', 'Theming', and 'Navigation' tabs in their respective directories within your new project.</p>
        </div>

        <div>
          <h3 className="font-medium text-lg mb-2">4. Initialize Git</h3>
          <p className="text-sm text-muted-foreground mb-2">Create a `.gitignore` file in your project root with the following content:</p>
          <CodeBlock code={gitIgnoreContent} language="text" />
        </div>
        
        <div>
          <h3 className="font-medium text-lg mb-2">5. Run your App</h3>
          <p className="text-sm text-muted-foreground mb-2">Initialize your git repository and start the development server.</p>
          <CodeBlock code={runCommands} language="bash" />
        </div>
      </div>
    </div>
  );
}

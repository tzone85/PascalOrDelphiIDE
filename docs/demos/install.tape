# VHS tape: Pholani install + boot demo (terminal)
# Render with: vhs docs/demos/install.tape

Output docs/demos/install.gif

Set FontSize 16
Set Width 1100
Set Height 600
Set Theme "Dracula"
Set TypingSpeed 35ms

Type "# 1. Clone & install"
Sleep 600ms
Enter
Type "git clone https://github.com/your-org/pholani.git && cd pholani"
Sleep 400ms
Enter
Type "npm install"
Sleep 800ms
Enter
Sleep 1200ms

Type "# 2. (Optional) install Free Pascal"
Sleep 600ms
Enter
Type "brew install fpc   # macOS"
Sleep 600ms
Enter

Type "# 3. Run tests (uses bundled fake-fpc, no fpc needed)"
Sleep 600ms
Enter
Type "npm test"
Sleep 800ms
Enter
Sleep 1500ms

Type "# 4. Start Pholani"
Sleep 500ms
Enter
Type "npm start"
Sleep 700ms
Enter
Sleep 1200ms

Type "# Open http://localhost:3000 in your browser"
Sleep 800ms
Enter
Sleep 1500ms

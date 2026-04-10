const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

const filesToFix = [
    'frontend/src/context/ExamContext.jsx',
    'frontend/src/context/NoticeContext.jsx',
    'frontend/src/context/SettingsContext.jsx',
    'frontend/src/context/TimetableContext.jsx',
    'frontend/src/context/UserContext.jsx',
    'frontend/src/context/FeeContext.jsx',
    'frontend/src/context/AttendanceContext.jsx',
    'frontend/src/pages/Teachers_staf/resources/TeacherResources.jsx',
    'frontend/src/pages/Teachers_staf/requests/TeacherRequests.jsx',
    'frontend/src/pages/Student/resources/StudentResources.jsx',
    'frontend/src/pages/Student/requests/StudentRequests.jsx',
    'frontend/src/pages/admin/Academics/Academics.jsx',
    'frontend/src/pages/admin/A_Dashboard/Dashboard.jsx',
    'frontend/src/pages/admin/NoticeBoard/CreateNotice.jsx',
    'frontend/src/pages/admin/User_Management/add_user.jsx',
    'frontend/src/services/attendance.service.js',
    'frontend/src/services/marks.service.js'
];

for (const file of filesToFix) {
    if (!fs.existsSync(file)) {
        console.log(`File not found locally: ${file}`);
        continue;
    }

    console.log(`Fixing ${file}`);
    
    let oldContent;
    try {
        oldContent = execSync(`git show HEAD~2:${file}`, { encoding: 'utf8' });
    } catch (e) {
        console.log(`Could not find history for ${file}, skipping.`);
        continue;
    }

    let currentContent = fs.readFileSync(file, 'utf8');

    const oldMatches = [...oldContent.matchAll(/http:\/\/localhost:5001(\/api\/[a-zA-Z0-9_/?=-]+)/g)];
    
    if (oldMatches.length === 0) {
        const fallbackMatches = [...oldContent.matchAll(/http:\/\/localhost:5001(\/api[a-zA-Z0-9_/?=-]*)/g)];
        if (fallbackMatches.length === 0) {
            console.log(`No URLs to replace in ${file}`);
            continue;
        }
    }

    let currentIndex = 0;
    const brokenRegex = /\`\$\{import\.meta\.env\.VITE_API_URL\}\/api\`/g;
    
    let replacedCount = 0;
    currentContent = currentContent.replace(brokenRegex, () => {
        if (currentIndex < oldMatches.length) {
            const originalPath = oldMatches[currentIndex][1]; 
            currentIndex++;
            replacedCount++;
            return `\`\${import.meta.env.VITE_API_URL}${originalPath}\``;
        }
        return `\`\${import.meta.env.VITE_API_URL}/api\``; 
    });

    if (replacedCount > 0) {
        fs.writeFileSync(file, currentContent);
        console.log(`Updated ${replacedCount} URLs in ${file}`);
    } else {
        console.log(`No broken URLs found to replace in ${file}`);
    }
}

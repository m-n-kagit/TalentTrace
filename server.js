import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 30010;

let browserContext = null;

async function getContext() {
    if (!browserContext) {
        browserContext = await chromium.launchPersistentContext(
            path.join(__dirname, 'linkedin-session'),
            {
                headless: false, // Set to false so the user can log in
                viewport: { width: 1280, height: 720 }
            }
        );
    }
    return browserContext;
}

app.get('/api/login', async (req, res) => {
    try {
        const context = await getContext();
        const page = await context.newPage();
        await page.goto('https://www.linkedin.com/login');
        res.json({ message: 'LinkedIn login page opened in browser.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to open LinkedIn.' });
    }
});

app.post('/api/search', async (req, res) => {
    const { years = ['2024', '2025'] } = req.body;

    try {
        const context = await getContext();
        const page = await context.newPage();

        // Construct LinkedIn search URL for people graduating in specified years
        // Note: educationEndYear is a common filter
        const yearFilter = JSON.stringify(years);
        const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=student&origin=FACETED_SEARCH&educationEndYear=${encodeURIComponent(yearFilter)}`;

        await page.goto(searchUrl);

        // Wait for results to load
        await page.waitForSelector('.reusable-search__result-container', { timeout: 10000 });

        const students = await page.evaluate(() => {
            const results = [];
            const items = document.querySelectorAll('.reusable-search__result-container');

            items.forEach(item => {
                const nameElement = item.querySelector('.entity-result__title-text a span[aria-hidden="true"]');
                const profileLink = item.querySelector('.entity-result__title-text a')?.href;
                const description = item.querySelector('.entity-result__primary-subtitle')?.innerText;

                if (nameElement && profileLink) {
                    results.push({
                        name: nameElement.innerText.trim(),
                        profileLink: profileLink,
                        description: description?.trim() || ''
                    });
                }
            });
            return results;
        });

        // For each student, we'd ideally visit their profile to get contact info
        // But for efficiency and stability, we'll return the list first
        // In a real scenario, we'd loop through profileLinks

        const studentsWithDetails = [];
        // Limit to first 5 for testing
        for (let i = 0; i < Math.min(students.length, 5); i++) {
            const student = students[i];
            try {
                const contactPage = await context.newPage();
                // Navigate to contact info overlay directly if possible, or profile first
                await contactPage.goto(student.profileLink);

                // Click "Contact info" button
                const contactInfoSelector = '#top-card-text-details-contact-info';
                await contactPage.waitForSelector(contactInfoSelector, { timeout: 5000 }).catch(() => null);

                let email = 'N/A';
                let phone = 'N/A';

                const contactBtn = await contactPage.$(contactInfoSelector);
                if (contactBtn) {
                    await contactBtn.click();
                    await contactPage.waitForSelector('.pv-contact-info', { timeout: 5000 }).catch(() => null);

                    email = await contactPage.evaluate(() => {
                        const emailSection = document.querySelector('.pv-contact-info__section--email a');
                        return emailSection ? emailSection.innerText.trim() : 'N/A';
                    });

                    phone = await contactPage.evaluate(() => {
                        const phoneSection = document.querySelector('.pv-contact-info__section--phone span:not(.visually-hidden)');
                        return phoneSection ? phoneSection.innerText.trim() : 'N/A';
                    });
                }

                studentsWithDetails.push({ ...student, email, phone });
                await contactPage.close();
            } catch (err) {
                console.error(`Error fetching details for ${student.name}:`, err);
                studentsWithDetails.push({ ...student, email: 'Error', phone: 'Error' });
            }
        }

        await page.close();
        res.json({ students: studentsWithDetails });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Search failed. Make sure you are logged in.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

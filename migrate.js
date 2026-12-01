import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('./data/lunojob.sqlite');
const cols = ['cpf', 'phone', 'birthdate', 'civil_status', 'social_networks', 'experience', 'education'];
for (const col of cols) {
    try {
        db.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
        console.log(`Added ${col}`);
    } catch (e) {
        console.log(`Column ${col} might already exist or error: ${e.message}`);
    }
}

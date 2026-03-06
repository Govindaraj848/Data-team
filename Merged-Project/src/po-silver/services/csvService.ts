import Papa from 'papaparse';
import { JewelryItem } from '../types';

export const fetchAndParseCSV = async (url: string): Promise<JewelryItem[]> => {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch CSV: ${response.statusText}`);
        }
        const csvText = await response.text();

        return new Promise((resolve, reject) => {
            Papa.parse<string[]>(csvText, {
                header: false, // Use index-based parsing
                skipEmptyLines: true,
                complete: (results) => {
                    const rows = results.data;

                    if (rows.length < 2) {
                        resolve([]);
                        return;
                    }

                    // Inspect the first row (headers) to find the PO Number column dynamically
                    const headers = rows[0];
                    const poIndex = headers.findIndex(h =>
                        h && (
                            h.toLowerCase().includes('po no') ||
                            h.toLowerCase().includes('po_no') ||
                            h.toLowerCase() === 'po' ||
                            h.toLowerCase().includes('po number')
                        )
                    );

                    // Map rows to JewelryItem based on specific column letters:
                    // A -> Index 0 (PO Number usually)
                    // B -> Index 1 (Date)
                    // D -> Index 3 (Design No)
                    // E -> Index 4 (Level1)
                    // F -> Index 5 (Level2)
                    // G -> Index 6 (Set)
                    // I -> Index 8 (Color)
                    // J -> Index 9 (Polish)
                    // K -> Index 10 (Style)
                    // L -> Index 11 (Size)
                    // M -> Index 12 (DMY7)
                    // N -> Index 13 (DMY8)
                    // Q -> Index 16 (QTY)
                    // R -> Index 17 (gram)

                    const mappedData: JewelryItem[] = rows.slice(1).map(row => {
                        return {
                            "PO Number": poIndex !== -1 ? (row[poIndex] || "") : "",
                            "Date": row[1] || "",   // Col B
                            "D.NO": row[3] || "",   // Col D
                            "Level1": row[4] || "", // Col E
                            "Level2": row[5] || "", // Col F
                            "Set": row[6] || "",    // Col G
                            "COLOR": row[8] || "",  // Col I
                            "POLISH": row[9] || "", // Col J
                            "STYLE": row[10] || "", // Col K
                            "SIZE": row[11] || "",  // Col L
                            "DMY7": row[12] || "",  // Col M
                            "DMY8": row[13] || "",  // Col N
                            "QTY": row[16] || "",   // Col Q
                            "gram": row[17] || "",  // Col R
                        };
                    });

                    resolve(mappedData);
                },
                error: (error: Error) => {
                    reject(error);
                }
            });
        });
    } catch (error) {
        console.error("Error fetching CSV", error);
        throw error;
    }
};

import ExcelJS from 'exceljs';
import FileSaver from 'file-saver';
import { MatchedItem } from '../types';

const MAX_IMAGE_DIMENSION = 1200;
const JPEG_QUALITY = 0.8;

const waterMarkImage = async (file: File, text: string): Promise<ArrayBuffer> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            let width = img.width;
            let height = img.height;

            if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
                if (width > height) {
                    height = (height / width) * MAX_IMAGE_DIMENSION;
                    width = MAX_IMAGE_DIMENSION;
                } else {
                    width = (width / height) * MAX_IMAGE_DIMENSION;
                    height = MAX_IMAGE_DIMENSION;
                }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                URL.revokeObjectURL(url);
                reject(new Error("Canvas context failed"));
                return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            const fontSize = Math.max(20, Math.floor(height * 0.05));
            ctx.font = `bold ${fontSize}px Arial`;
            ctx.fillStyle = "#FF0000";
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = Math.max(1.5, fontSize / 15);

            const padding = Math.floor(fontSize / 2);

            const textMetrics = ctx.measureText(text);
            const x = width - textMetrics.width - padding;
            const y = height - padding;

            ctx.strokeText(text, x, y);
            ctx.fillText(text, x, y);

            canvas.toBlob((blob) => {
                URL.revokeObjectURL(url);
                if (blob) {
                    blob.arrayBuffer().then(resolve).catch(reject);
                } else {
                    reject(new Error("Blob creation failed"));
                }
            }, 'image/jpeg', JPEG_QUALITY);
        };
        img.onerror = (e) => {
            URL.revokeObjectURL(url);
            reject(e);
        }
        img.src = url;
    });
};

export const generateCatalogExcel = async (
    items: MatchedItem[],
    poNumber: string
) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`PO ${poNumber}`);

    // Setup column widths (10 columns: A to J)
    worksheet.columns = [
        { key: 'colA', width: 40 }, // Image Column
        { key: 'colB', width: 15 }, // D.NO
        { key: 'colC', width: 15 }, // COLOR
        { key: 'colD', width: 15 }, // POLISH
        { key: 'colE', width: 20 }, // STYLE
        { key: 'colF', width: 10 }, // SIZE
        { key: 'colG', width: 15 }, // DMY7
        { key: 'colH', width: 15 }, // DMY8
        { key: 'colI', width: 12 }, // Gram (Now Column I)
        { key: 'colJ', width: 12 }, // QTY (Now Column J)
    ];

    // Calculate Grand Total Qty
    const totalQty = items.reduce((sum, item) => sum + Number(item.data['QTY'] || 0), 0);

    // --- Row 1: PO Number ---
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = `PO Number: ${poNumber}`;
    titleCell.font = { bold: true, size: 14 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDDDDDD' }
    };

    // --- Row 2: Total Qty Styled ---
    worksheet.mergeCells('A2:J2');
    const totalCell = worksheet.getCell('A2');
    totalCell.value = `Total Qty: ${totalQty}`;
    totalCell.font = { bold: true, size: 26, color: { argb: 'FFFF0000' } }; // Red Text
    totalCell.alignment = { horizontal: 'center', vertical: 'middle' };
    totalCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFFF00' } // Yellow Background
    };
    worksheet.getRow(2).height = 45; // Taller for size 26

    // Group Items by D.NO
    const groups = new Map<string, MatchedItem[]>();
    items.forEach(item => {
        const dno = (item.data['D.NO'] || 'UNKNOWN').toString().trim();
        if (!groups.has(dno)) {
            groups.set(dno, []);
        }
        groups.get(dno)?.push(item);
    });

    let currentRow = 4; // Start after summary rows
    const FIXED_DATA_ROWS = 11;

    for (const [dno, groupItems] of groups) {
        const headerRowIndex = currentRow;
        const dataStartIndex = currentRow + 1;
        const lastRowIndex = currentRow + FIXED_DATA_ROWS;

        const itemData = groupItems[0]?.data;
        const l1 = itemData?.['Level1'] || "";
        const setVal = itemData?.['Set'] || "";
        const l2 = itemData?.['Level2'] || "";
        const productName = `${l1} ${setVal} ${l2}`.replace(/\s+/g, ' ').trim();

        // --- Header Row ---
        const productCell = worksheet.getCell(`A${headerRowIndex}`);
        productCell.value = productName;
        productCell.font = { bold: true, size: 11 };
        productCell.alignment = { horizontal: 'left', vertical: 'middle' };
        productCell.border = {
            top: { style: 'medium' },
            left: { style: 'medium' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };

        // Updated Header Labels: Gram is before QTY
        const headerLabels = ["D.NO", "COLOR", "POLISH", "STYLE", "SIZE", "DMY7", "DMY8", "Gram", "QTY"];
        headerLabels.forEach((label, idx) => {
            const colIndex = idx + 2; // Starts from B (2)
            const cell = worksheet.getCell(headerRowIndex, colIndex);
            cell.value = label;
            cell.font = { bold: true };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = {
                top: { style: 'medium' },
                bottom: { style: 'thin' },
                right: (colIndex === 10) ? { style: 'medium' } : { style: 'thin' }
            };
        });

        // --- Data Rows ---
        for (let i = 0; i < FIXED_DATA_ROWS; i++) {
            const rowIndex = dataStartIndex + i;
            const item = groupItems[i];

            if (item) {
                const data = item.data;
                worksheet.getCell(`B${rowIndex}`).value = data['D.NO'];
                worksheet.getCell(`C${rowIndex}`).value = data['COLOR'];
                worksheet.getCell(`D${rowIndex}`).value = data['POLISH'];
                worksheet.getCell(`E${rowIndex}`).value = data['STYLE'];
                worksheet.getCell(`F${rowIndex}`).value = data['SIZE'];
                worksheet.getCell(`G${rowIndex}`).value = data['DMY7'];
                worksheet.getCell(`H${rowIndex}`).value = data['DMY8'];
                worksheet.getCell(`I${rowIndex}`).value = data['gram']; // Gram in I
                worksheet.getCell(`J${rowIndex}`).value = Number(data['QTY'] || 0); // QTY in J
            }

            for (let c = 2; c <= 10; c++) {
                const cell = worksheet.getCell(rowIndex, c);
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                const isBottomRow = (i === FIXED_DATA_ROWS - 1);
                cell.border = {
                    left: { style: 'thin', color: { argb: 'FFEEEEEE' } },
                    right: (c === 10) ? { style: 'medium' } : { style: 'thin', color: { argb: 'FFEEEEEE' } },
                    bottom: isBottomRow ? { style: 'medium' } : { style: 'thin', color: { argb: 'FFEEEEEE' } }
                };
            }
        }

        // --- Image ---
        worksheet.mergeCells(`A${dataStartIndex}:A${lastRowIndex}`);
        const imageCell = worksheet.getCell(`A${dataStartIndex}`);
        imageCell.alignment = { vertical: 'middle', horizontal: 'center' };
        imageCell.border = {
            left: { style: 'medium' },
            right: { style: 'thin' },
            bottom: { style: 'medium' }
        };

        const representativeItem = groupItems.find(i => i.imageFile) || groupItems[0];

        if (representativeItem && representativeItem.imageFile) {
            try {
                const watermarkedBuffer = await waterMarkImage(representativeItem.imageFile, dno);
                const imageId = workbook.addImage({
                    buffer: watermarkedBuffer,
                    extension: 'jpeg',
                });

                worksheet.addImage(imageId, {
                    tl: { col: 0, row: dataStartIndex - 1 } as any,
                    br: { col: 1, row: lastRowIndex } as any,
                    editAs: 'oneCell'
                });
            } catch (e) {
                imageCell.value = "Image Error";
            }
        } else {
            imageCell.value = "No Image";
        }

        worksheet.getRow(headerRowIndex).height = 25;
        const ROW_HEIGHT = 40;
        for (let r = dataStartIndex; r <= lastRowIndex; r++) {
            worksheet.getRow(r).height = ROW_HEIGHT;
        }

        currentRow = lastRowIndex + 2;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    FileSaver.saveAs(blob, `PO_${poNumber}_Catalog.xlsx`);
};

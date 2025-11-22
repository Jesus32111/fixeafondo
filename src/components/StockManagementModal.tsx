import React, { useState, useEffect } from 'react';
import { X, Plus, Save, AlertCircle, Grid, Columns } from 'lucide-react';

interface StockManagementModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (stockCount: number, credentials: any[]) => void;
    initialData?: any[]; // Para editar si ya existen datos
}

export const StockManagementModal: React.FC<StockManagementModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
    // Configuración inicial
    const [rowCount, setRowCount] = useState(1);
    const [headers, setHeaders] = useState<string[]>(['Usuario', 'Contraseña']);

    // Matriz de datos: Array de Arrays de strings para facilitar la edición en grid
    const [gridData, setGridData] = useState<string[][]>([['', '']]);

    // Error de validación
    const [error, setError] = useState<string | null>(null);

    // Cargar datos iniciales si existen (edición futura)
    useEffect(() => {
        if (isOpen) {
            if (initialData && initialData.length > 0) {
                const keys = Object.keys(initialData[0]);
                setHeaders(keys);
                setRowCount(initialData.length);
                setGridData(initialData.map(item => keys.map(k => item[k] || '')));
            } else {
                // Resetear si es nuevo
                setRowCount(1);
                setHeaders(['Usuario', 'Contraseña']);
                setGridData([['', '']]);
            }
            setError(null);
        }
    }, [isOpen, initialData]);

    // Manejar cambio de cantidad de filas (Stock)
    const handleRowCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const count = parseInt(e.target.value) || 0;
        if (count < 0) return;
        setRowCount(count);

        // Ajustar gridData: Mantener existentes, añadir vacíos o recortar
        setGridData(prev => {
            const newData = [...prev];
            if (count > prev.length) {
                // Añadir filas vacías
                const rowsToAdd = count - prev.length;
                for (let i = 0; i < rowsToAdd; i++) {
                    newData.push(new Array(headers.length).fill(''));
                }
            } else if (count < prev.length) {
                // Recortar (eliminar las últimas)
                return newData.slice(0, count);
            }
            return newData;
        });
    };

    // Manejar cambio de encabezados
    const handleHeaderChange = (index: number, value: string) => {
        const newHeaders = [...headers];
        newHeaders[index] = value;
        setHeaders(newHeaders);
    };

    // Añadir columna
    const addColumn = () => {
        setHeaders([...headers, `Campo ${headers.length + 1}`]);
        setGridData(prev => prev.map(row => [...row, '']));
    };

    // Eliminar columna
    const removeColumn = (index: number) => {
        if (headers.length <= 2) {
            alert("Debe haber mínimo 2 columnas.");
            return;
        }
        setHeaders(headers.filter((_, i) => i !== index));
        setGridData(prev => prev.map(row => row.filter((_, i) => i !== index)));
    };

    // Manejar cambio en celda
    const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
        const newData = [...gridData];
        newData[rowIndex] = [...newData[rowIndex]]; // Copia de la fila
        newData[rowIndex][colIndex] = value;
        setGridData(newData);
        if (error) setError(null);
    };

    // Guardar y Validar
    const handleSave = () => {
        // 1. Verificar filas vacías
        const hasEmptyCells = gridData.some(row => row.some(cell => !cell.trim()));
        if (hasEmptyCells) {
            setError("Todas las celdas deben estar llenas antes de guardar.");
            return;
        }

        // 2. Verificar encabezados vacíos
        if (headers.some(h => !h.trim())) {
            setError("Todos los encabezados de columna deben tener nombre.");
            return;
        }

        // 3. Convertir Matriz a Array de Objetos para el backend
        const structuredData = gridData.map(row => {
            const obj: any = {};
            headers.forEach((header, index) => {
                obj[header] = row[index];
            });
            return obj;
        });

        onSave(rowCount, structuredData);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex justify-center items-center p-4">
            <div className="bg-surface w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl border border-border flex flex-col animate-fadeIn">

                {/* Header */}
                <div className="p-6 border-b border-border flex justify-between items-center bg-surface rounded-t-2xl">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                            <Grid className="text-primary" /> Gestión de Stock
                        </h2>
                        <p className="text-textSecondary text-sm">Define la estructura y llena los datos de las cuentas.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition text-textSecondary">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Controles Superiores */}
                <div className="p-6 bg-background/50 grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-border">
                    {/* Control de Filas (Stock) */}
                    <div>
                        <label className="block text-sm font-bold text-textSecondary mb-2">Cantidad de Stock (Filas)</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="number"
                                min="1"
                                value={rowCount}
                                onChange={handleRowCountChange}
                                className="w-32 bg-surface border border-border rounded-lg px-4 py-2 text-white focus:ring-primary focus:border-primary outline-none font-mono text-lg"
                            />
                            <span className="text-xs text-textSecondary">filas generadas</span>
                        </div>
                    </div>

                    {/* Control de Columnas */}
                    <div>
                        <label className="block text-sm font-bold text-textSecondary mb-2 flex items-center gap-2">
                            <Columns size={14} /> Columnas (Encabezados)
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {headers.map((header, index) => (
                                <div key={index} className="flex items-center bg-surface border border-border rounded-lg px-2 py-1">
                                    <input
                                        type="text"
                                        value={header}
                                        onChange={(e) => handleHeaderChange(index, e.target.value)}
                                        className="bg-transparent text-xs text-white outline-none w-20 font-bold"
                                    />
                                    {headers.length > 2 && (
                                        <button onClick={() => removeColumn(index)} className="ml-1 text-error hover:text-red-400">
                                            <X size={12} />
                                        </button>
                                    )}
                                </div>
                            ))}
                            <button
                                onClick={addColumn}
                                className="px-3 py-1 bg-primary/20 text-primary rounded-lg text-xs font-bold hover:bg-primary/30 transition flex items-center gap-1"
                            >
                                <Plus size={12} /> Columna
                            </button>
                        </div>
                    </div>
                </div>

                {/* Grid / Tabla */}
                <div className="flex-grow overflow-auto p-6 custom-scrollbar bg-[#1a1a1a]">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className="p-2 text-left text-xs text-textSecondary w-12">#</th>
                                {headers.map((h, i) => (
                                    <th key={i} className="p-2 text-left text-sm font-bold text-primary border-b border-border min-w-[200px]">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {gridData.map((row, rowIndex) => (
                                <tr key={rowIndex} className="hover:bg-white/5 group">
                                    <td className="p-2 text-xs text-textSecondary font-mono border-b border-white/5">{rowIndex + 1}</td>
                                    {row.map((cell, colIndex) => (
                                        <td key={colIndex} className="p-2 border-b border-white/5">
                                            <input
                                                type="text"
                                                value={cell}
                                                onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                                                placeholder={`Ingresa ${headers[colIndex]}`}
                                                className={`w-full bg-transparent border-none outline-none text-sm transition-colors p-2 rounded
                                            ${!cell.trim() ? 'bg-error/5 ring-1 ring-error/30 placeholder-error/50' : 'text-white focus:bg-white/5'}
                                        `}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-border bg-surface rounded-b-2xl flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        {error && (
                            <div className="text-error text-sm font-semibold flex items-center animate-bounce">
                                <AlertCircle className="w-4 h-4 mr-2" /> {error}
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3">
                        <button onClick={onClose} className="px-6 py-3 rounded-xl text-textSecondary hover:bg-white/5 transition font-semibold">
                            Cancelar
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 hover:scale-105 transition-all flex items-center gap-2"
                        >
                            <Save className="w-5 h-5" />
                            Guardar Stock
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};
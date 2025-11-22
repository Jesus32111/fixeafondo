import React, { useState, useEffect } from 'react';
import { X, Save, Trash2, Pencil, Plus, Image as ImageIcon, Upload } from 'lucide-react';

interface Category {
    id: number;
    name: string;
    logo_url: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    categories: Category[]; // Recibimos las categorías actuales
}

const API_URL = import.meta.env.VITE_API_URL;

export const CategoryManagementModal: React.FC<Props> = ({ isOpen, onClose, categories }) => {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState({ name: '', logoUrl: '' });
    const [isCreating, setIsCreating] = useState(false);
    const [loading, setLoading] = useState(false);

    // Resetear form al cerrar o cambiar modo
    const resetForm = () => {
        setFormData({ name: '', logoUrl: '' });
        setEditingId(null);
        setIsCreating(false);
    };

    const handleEdit = (cat: Category) => {
        setFormData({ name: cat.name, logoUrl: cat.logo_url });
        setEditingId(cat.id);
        setIsCreating(false);
    };

    // Manejo de subida de archivo (Convertir a Base64 para guardar como string)
    // NOTA: En producción idealmente se subiría a un bucket S3/Cloudinary.
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const url = isCreating ? `${API_URL}/categories` : `${API_URL}/categories/${editingId}`;
            const method = isCreating ? 'POST' : 'PUT';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (!res.ok) throw new Error("Error en la operación");

            resetForm();
        } catch (error) {
            alert("Error al guardar la categoría.");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("¿Seguro que quieres borrar esta categoría?")) return;
        try {
            await fetch(`${API_URL}/categories/${id}`, { method: 'DELETE' });
        } catch (error) {
            alert("Error al eliminar.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-sm flex justify-center items-center p-4">
            <div className="bg-surface w-full max-w-2xl rounded-2xl shadow-2xl border border-border flex flex-col max-h-[90vh]">

                <div className="p-6 border-b border-border flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <ImageIcon className="text-primary" /> Gestión de Categorías
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-textSecondary"><X size={20} /></button>
                </div>

                <div className="flex-grow overflow-y-auto p-6 custom-scrollbar space-y-4">

                    {/* Formulario de Creación/Edición */}
                    {(isCreating || editingId) && (
                        <form onSubmit={handleSubmit} className="bg-black/30 p-4 rounded-xl border border-primary/30 mb-6 animate-fadeIn">
                            <h4 className="text-sm font-bold text-primary mb-3">{isCreating ? 'Nueva Categoría' : 'Editar Categoría'}</h4>
                            <div className="grid gap-4">
                                <div>
                                    <label className="text-xs text-textSecondary block mb-1">Nombre</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-surface border border-border rounded p-2 text-white focus:border-primary outline-none"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-textSecondary block mb-1">Imagen (URL o Archivo)</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="https://..."
                                            value={formData.logoUrl}
                                            onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                                            className="flex-grow bg-surface border border-border rounded p-2 text-white focus:border-primary outline-none text-xs"
                                        />
                                        <label className="cursor-pointer bg-white/10 p-2 rounded border border-white/10 hover:bg-white/20 flex items-center justify-center">
                                            <Upload size={16} className="text-white" />
                                            <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                                        </label>
                                    </div>
                                    {formData.logoUrl && (
                                        <img src={formData.logoUrl} alt="Preview" className="mt-2 h-16 w-16 object-cover rounded border border-white/10" />
                                    )}
                                </div>
                                <div className="flex justify-end gap-2 mt-2">
                                    <button type="button" onClick={resetForm} className="px-3 py-1 text-xs font-bold text-textSecondary hover:text-white">Cancelar</button>
                                    <button type="submit" disabled={loading} className="px-4 py-1 bg-primary text-white text-xs font-bold rounded hover:bg-primary/90">
                                        {loading ? <span className="animate-spin">...</span> : <Save size={14} className="inline mr-1" />} Guardar
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {/* Lista de Categorías */}
                    {!isCreating && !editingId && (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="w-full py-3 border border-dashed border-border rounded-xl text-textSecondary hover:text-primary hover:border-primary hover:bg-primary/5 transition flex items-center justify-center gap-2"
                        >
                            <Plus size={18} /> Añadir Nueva Categoría
                        </button>
                    )}

                    <div className="space-y-2">
                        {categories.map(cat => (
                            <div key={cat.id} className="flex items-center justify-between p-3 bg-surface border border-border rounded-xl hover:border-white/20 transition">
                                <div className="flex items-center gap-3">
                                    <img src={cat.logo_url} alt={cat.name} className="w-10 h-10 object-contain bg-black/50 rounded-lg p-1" />
                                    <span className="font-bold text-white">{cat.name}</span>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleEdit(cat)} className="p-2 hover:bg-white/10 rounded text-primary"><Pencil size={16} /></button>
                                    <button onClick={() => handleDelete(cat.id)} className="p-2 hover:bg-white/10 rounded text-error"><Trash2 size={16} /></button>
                                </div>
                            </div>
                        ))}
                    </div>

                </div>
            </div>
        </div>
    );
};
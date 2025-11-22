import React, { useState, useEffect } from 'react';
import {
  X, Package, Tag, FileText, Image, Clock, Truck, Settings,
  DollarSign, ChevronDown, Box, Info, Zap, ClipboardList, Calendar, Save, Plus
} from 'lucide-react';
import { StockManagementModal } from './StockManagementModal';
import { Product } from '../types/product';
import { useScrollLock } from '../hooks/useScrollLock'; // ➕ Importar hook de bloqueo

// Definición de la estructura de categoría para el prop
interface Category {
  id: number;
  name: string;
}

interface ProductCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (productData: any) => void;
  categories: any[]; // Recibe categorías dinámicas
  productToEdit?: Product | null; // ✅ Prop para modo edición
}

// Componente auxiliar para campos de entrada (Se omite el cuerpo por brevedad)
const FormInput: React.FC<any> = ({ label, name, type, value, onChange, icon, placeholder, isTextArea = false, required = false, readOnly = false, onClick, step }) => (
  <div className="space-y-1">
    <label htmlFor={name} className="text-sm font-medium text-textSecondary flex items-center">
      {icon}
      <span className="ml-2">{label} {required && <span className="text-error ml-1">*</span>}</span>
    </label>
    {isTextArea ? (
      <textarea
        id={name}
        name={name}
        rows={3}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-black/30 border border-white/10 rounded-lg py-2 px-4 text-white placeholder-textSecondary focus:border-primary outline-none transition-colors resize-none"
      />
    ) : (
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        readOnly={readOnly}
        onClick={onClick}
        step={step || (type === 'number' ? '0.01' : undefined)}
        className={`w-full bg-black/30 border border-white/10 rounded-lg py-2 px-4 text-white placeholder-textSecondary focus:border-primary outline-none transition-colors ${readOnly ? 'cursor-pointer hover:bg-white/5' : ''}`}
      />
    )}
  </div>
);

// Componente auxiliar para campos de selección (Se omite el cuerpo por brevedad)
const FormSelect: React.FC<any> = ({ label, name, value, onChange, icon, options, placeholder, required = false }) => (
  <div className="space-y-1">
    <label htmlFor={name} className="text-sm font-medium text-textSecondary flex items-center">
      {icon}
      <span className="ml-2">{label} {required && <span className="text-error ml-1">*</span>}</span>
    </label>
    <div className="relative">
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full appearance-none bg-black/30 border border-white/10 rounded-lg py-2 px-4 text-white focus:border-primary outline-none transition-colors cursor-pointer"
      >
        <option value="" disabled className="bg-surface text-gray-500">
          {placeholder || `Selecciona ${label}`}
        </option>
        {options.map((option: any, index: number) => {
          const val = typeof option === 'string' ? option : option.name;
          const key = typeof option === 'string' ? index : option.id || index;
          return (
            <option key={key} value={val} className="bg-surface text-white">
              {val}
            </option>
          );
        })}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-textSecondary pointer-events-none" />
    </div>
  </div>
);

export const ProductCreationModal: React.FC<ProductCreationModalProps> = ({ isOpen, onClose, onSubmit, categories, productToEdit }) => {
  if (!isOpen) return null;

  useScrollLock(true); // 🔒 Bloquea el scroll del fondo cuando el modal está abierto

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'pricing' | 'stock' | 'content'>('details');
  const isEditMode = !!productToEdit;

  // Estado para los datos del producto
  const [formData, setFormData] = useState({
    category: '',
    name: '',
    productDetails: '',
    description: '',    // "Términos de Uso" / Descripción corta
    instructions: '',
    isRenewable: false,
    deliveryMethod: '',
    duration: '',
    type: '',
    stock: 0,
    credentials: [] as any[],
    priceStandard: '',
    pricePremium: '',
    priceRenewalStandard: '',
    priceRenewalPremium: '',
    image1: '',
    image2: '',
    image3: '',
  });

  // ✅ EFECTO: Cargar datos si es edición
  useEffect(() => {
    if (productToEdit) {
      setFormData({
        category: productToEdit.platform,
        name: productToEdit.name,
        productDetails: productToEdit.productDetails || '',
        description: productToEdit.description || '',
        instructions: productToEdit.instructions || '',
        isRenewable: productToEdit.isRenewable || false,
        deliveryMethod: productToEdit.delivery,
        duration: productToEdit.duration,
        type: productToEdit.type,
        stock: productToEdit.stock,
        credentials: [], // En edición, credentials arranca vacío (solo para añadir NUEVO stock)
        priceStandard: productToEdit.priceStandard.toString(),
        pricePremium: productToEdit.pricePremium ? productToEdit.pricePremium.toString() : '',
        priceRenewalStandard: productToEdit.priceRenewalStandard ? productToEdit.priceRenewalStandard.toString() : '',
        priceRenewalPremium: productToEdit.priceRenewalPremium ? productToEdit.priceRenewalPremium.toString() : '',
        image1: productToEdit.imageUrl || '',
        image2: productToEdit.images && productToEdit.images[1] ? productToEdit.images[1] : '',
        image3: productToEdit.images && productToEdit.images[2] ? productToEdit.images[2] : '',
      });
    } else {
      // Reset para nuevo producto
      setFormData({
        category: '', name: '', productDetails: '', description: '', instructions: '',
        isRenewable: false, deliveryMethod: 'Automática', duration: '30 Días', type: 'Cuenta',
        stock: 0, credentials: [],
        priceStandard: '', pricePremium: '', priceRenewalStandard: '', priceRenewalPremium: '',
        image1: '', image2: '', image3: ''
      });
    }
  }, [productToEdit, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setFormData(prev => ({
      ...prev,
      [name]: val,
    }));
  };

  // Callback cuando se guarda el stock desde el modal secundario
  const handleStockSave = (count: number, data: any[]) => {
    setFormData(prev => ({
      ...prev,
      // Si es edición, sumamos al stock existente visualmente (aunque al backend solo se manda lo nuevo en stockToAdd)
      // Pero para visualización del usuario:
      stock: isEditMode ? prev.stock + count : count,
      credentials: data
    }));
  };

  const isOnRequest = formData.deliveryMethod === 'A pedido';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validación básica
    if (!formData.name || !formData.category || !formData.deliveryMethod || !formData.duration || !formData.type || !formData.priceStandard || !formData.image1) {
      alert('Por favor, completa los campos obligatorios.');
      return;
    }

    // Validación de stock para autoentrega
    if (!isOnRequest && !isEditMode && (formData.stock === 0 || formData.credentials.length === 0)) {
      alert('Debes añadir stock (cuentas) al producto antes de crearlo.');
      return;
    }

    const submissionData = {
      id: productToEdit?.id,
      name: formData.name,
      platform: formData.category,
      productDetails: formData.productDetails,
      description: formData.description,
      instructions: formData.instructions,
      isRenewable: formData.isRenewable,
      delivery: formData.deliveryMethod,
      duration: formData.duration,
      type: formData.type,
      priceStandard: parseFloat(formData.priceStandard),
      pricePremium: parseFloat(formData.pricePremium) || 0,
      priceRenewalStandard: formData.isRenewable ? parseFloat(formData.priceRenewalStandard) : 0,
      priceRenewalPremium: formData.isRenewable ? (parseFloat(formData.priceRenewalPremium) || 0) : 0,
      imageUrl: formData.image1,
      images: [formData.image1, formData.image2, formData.image3].filter(Boolean),
      // Lógica de stock
      stockToAdd: isOnRequest ? 0 : (isEditMode ? formData.credentials.length : formData.stock),
      stock: isOnRequest ? 0 : (isEditMode ? formData.credentials.length : formData.stock),
      credentials: isOnRequest ? [] : formData.credentials,
      provider: 'MeluStreaming',
      iconName: 'Package'
    };

    onSubmit(submissionData);
  };

  return (
    <>
      <div
        // ⚙️ Z-INDEX ALTO (10000) + FONDO OPACADO Y FIJO (Solución Definitiva)
        className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-sm flex justify-center items-center p-4 animate-fadeIn"
        onClick={onClose}
      >
        <div
          // Permite que el modal tenga scroll interno si es necesario (max-h-[90vh])
          className="bg-surface rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden transform transition-all duration-300 border border-white/10 relative flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
            <div>
              <h2 className="text-2xl font-extrabold text-white flex items-center">
                <Package className="w-6 h-6 mr-2 text-primary" />
                {isEditMode ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <p className="text-textSecondary text-sm mt-1">
                {isEditMode ? 'Modifica los detalles o añade stock' : 'Completa la información para publicar'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 bg-white/5 rounded-full text-textSecondary hover:bg-error/20 hover:text-error transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/10 px-6 bg-black/20 overflow-x-auto">
            {[
              { id: 'details', label: 'Detalles', icon: FileText },
              { id: 'pricing', label: 'Precios', icon: DollarSign },
              { id: 'stock', label: 'Stock y Entrega', icon: Settings },
              { id: 'content', label: 'Contenido', icon: Info },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-4 px-4 border-b-2 transition-colors font-medium text-sm whitespace-nowrap ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-textSecondary hover:text-white'
                  }`}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-grow">
            <div className="space-y-6">

              {/* --- TAB: DETALLES --- */}
              {activeTab === 'details' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                  <div className="space-y-4">
                    <FormSelect
                      label="Categoría"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      icon={<Tag className="w-4 h-4" />}
                      options={categories}
                      required
                    />
                    <FormInput
                      label="Nombre del producto"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleChange}
                      icon={<FileText className="w-4 h-4" />}
                      placeholder="Ej: Netflix Premium 1 mes"
                      required
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormSelect
                        label="Tipo"
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        icon={<Tag className="w-4 h-4" />}
                        options={['Cuenta', 'Perfil', 'Pantalla', 'Código']}
                        required
                      />
                      <FormInput
                        label="Duración"
                        name="duration"
                        type="text"
                        value={formData.duration}
                        onChange={handleChange}
                        icon={<Clock className="w-4 h-4" />}
                        placeholder="Ej: 30 Días"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <FormInput
                      label="URL Imagen Principal"
                      name="image1"
                      type="text"
                      value={formData.image1}
                      onChange={handleChange}
                      icon={<Image className="w-4 h-4" />}
                      placeholder="https://..."
                      required
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormInput label="URL Imagen 2 (Opcional)" name="image2" type="text" value={formData.image2} onChange={handleChange} icon={<Image className="w-4 h-4" />} />
                      <FormInput label="URL Imagen 3 (Opcional)" name="image3" type="text" value={formData.image3} onChange={handleChange} icon={<Image className="w-4 h-4" />} />
                    </div>

                    {/* Previsualización de imagen */}
                    <div className="h-24 bg-black/40 rounded-lg border border-white/10 flex items-center justify-center overflow-hidden relative">
                      {formData.image1 ? (
                        <img src={formData.image1} alt="Preview" className="w-full h-full object-cover opacity-80" />
                      ) : (
                        <span className="text-textSecondary text-xs flex items-center"><Image size={14} className="mr-1" /> Vista previa</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* --- TAB: PRECIOS --- */}
              {activeTab === 'pricing' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                  {/* Precios Base */}
                  <div className="bg-primary/5 p-6 rounded-xl border border-primary/20">
                    <h4 className="text-primary font-bold mb-4 flex items-center gap-2"><DollarSign size={18} /> Precios de Venta</h4>
                    <div className="space-y-4">
                      <FormInput
                        label="Precio Cliente (Estándar)"
                        name="priceStandard"
                        type="number"
                        value={formData.priceStandard}
                        onChange={handleChange}
                        icon={<DollarSign className="w-4 h-4" />}
                        placeholder="0.00"
                        required
                      />
                      <FormInput
                        label="Precio Distribuidor (Premium)"
                        name="pricePremium"
                        type="number"
                        value={formData.pricePremium}
                        onChange={handleChange}
                        icon={<Zap className="w-4 h-4 text-accent" />}
                        placeholder="Opcional (Hereda estándar)"
                      />
                    </div>
                  </div>

                  {/* Renovaciones */}
                  <div className="bg-surface p-6 rounded-xl border border-white/10">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2"><Calendar size={18} /> Renovaciones</h4>
                    <div className="mb-4">
                      <label className="flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          name="isRenewable"
                          checked={formData.isRenewable}
                          onChange={handleChange}
                          className="w-5 h-5 rounded border-gray-600 text-primary focus:ring-primary bg-black/50"
                        />
                        <span className="ml-2 text-sm font-medium text-textSecondary">Habilitar Renovaciones</span>
                      </label>
                    </div>

                    {formData.isRenewable && (
                      <div className="space-y-4 animate-fadeIn">
                        <FormInput
                          label="Precio Renovación Cliente"
                          name="priceRenewalStandard"
                          type="number"
                          value={formData.priceRenewalStandard}
                          onChange={handleChange}
                          icon={<DollarSign className="w-4 h-4" />}
                          placeholder="0.00"
                        />
                        <FormInput
                          label="Precio Renovación Distribuidor"
                          name="priceRenewalPremium"
                          type="number"
                          value={formData.priceRenewalPremium}
                          onChange={handleChange}
                          icon={<Zap className="w-4 h-4" />}
                          placeholder="0.00"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --- TAB: STOCK --- */}
              {activeTab === 'stock' && (
                <div className="space-y-6 animate-fadeIn">
                  <FormSelect
                    label="Método de Entrega"
                    name="deliveryMethod"
                    value={formData.deliveryMethod}
                    onChange={handleChange}
                    icon={<Truck className="w-4 h-4" />}
                    options={['Autoentrega', 'A pedido']}
                    required
                  />

                  {isOnRequest ? (
                    <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl text-blue-200 text-sm flex items-center gap-3">
                      <Info size={24} className="flex-shrink-0" />
                      <div>
                        <p className="font-bold">Modo "A Pedido" Activado</p>
                        <p className="opacity-80">No necesitas cargar stock ahora. El cliente te contactará por WhatsApp para coordinar la entrega tras la compra.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-surface p-6 rounded-xl border border-white/10">
                      <div className="flex justify-between items-center mb-4">
                        <label className="text-sm font-medium text-textSecondary flex items-center">
                          <Box className="w-4 h-4 mr-2" /> Gestión de Stock
                        </label>
                        <span className={`text-xs px-2 py-1 rounded border ${formData.stock > 0 ? 'bg-success/10 border-success/30 text-success' : 'bg-error/10 border-error/30 text-error'}`}>
                          {formData.stock} Disponibles
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsStockModalOpen(true)}
                        className="w-full py-4 border-2 border-dashed border-border hover:border-primary/50 rounded-xl text-textSecondary hover:text-primary bg-black/20 hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-2 group"
                      >
                        <Settings className="w-8 h-8 opacity-50 group-hover:opacity-100 transition-opacity" />
                        <span className="font-bold">
                          {isEditMode ? 'Añadir más cuentas/códigos' : 'Cargar Credenciales'}
                        </span>
                        <span className="text-xs opacity-70">
                          {isEditMode && formData.credentials.length > 0
                            ? `${formData.credentials.length} credenciales nuevas en cola`
                            : 'Haz clic para gestionar el inventario'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* --- TAB: CONTENIDO --- */}
              {activeTab === 'content' && (
                <div className="space-y-6 animate-fadeIn">
                  <FormInput
                    label="Descripción Corta / Términos"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    icon={<FileText className="w-4 h-4" />}
                    placeholder="Ej: Prohibido cambiar contraseña. Garantía 30 días."
                    isTextArea
                    required
                  />

                  <FormInput
                    label="Detalles del Producto (Público)"
                    name="productDetails"
                    value={formData.productDetails}
                    onChange={handleChange}
                    icon={<Info className="w-4 h-4" />}
                    placeholder="Características completas del servicio..."
                    isTextArea
                  />

                  <FormInput
                    label="Instrucciones de Entrega (Privado)"
                    name="instructions"
                    value={formData.instructions}
                    onChange={handleChange}
                    icon={<ClipboardList className="w-4 h-4" />}
                    placeholder="Instrucciones que verá el cliente solo después de comprar..."
                    isTextArea
                  />
                </div>
              )}

            </div>
          </form>

          {/* Footer */}
          <div className="p-6 border-t border-white/10 bg-white/5 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-xl font-bold text-textSecondary hover:bg-white/10 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-8 py-2 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all transform hover:scale-105 flex items-center gap-2"
            >
              {isEditMode ? <Save size={18} /> : <Plus size={18} />}
              {isEditMode ? 'Guardar Cambios' : 'Crear Producto'}
            </button>
          </div>

        </div>
      </div>

      {/* Modal de Gestión de Stock */}
      <StockManagementModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onSave={handleStockSave}
        initialData={formData.credentials} // Pasamos credenciales actuales (o vacías si es edición limpia)
      />
    </>
  );
};
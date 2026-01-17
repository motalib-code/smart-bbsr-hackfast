import React, { useState, useRef } from 'react';
import { Ingredient, Category, Freshness, HealthFilter, ChefPersona, MealType } from '../types';
import { Check, X, Sparkles, Heart, Gift, Plus, UserCircle2, ChevronDown, Leaf, AlertTriangle, AlertCircle, Sun, Utensils, Moon, Cookie, Camera, Trash2, Upload } from 'lucide-react';
import { analyzeImageForIngredients } from '../services/geminiService';

interface IngredientEditorProps {
  ingredients: Ingredient[];
  setIngredients: React.Dispatch<React.SetStateAction<Ingredient[]>>;
  healthFilter: HealthFilter;
  setHealthFilter: (filter: HealthFilter) => void;
  persona: ChefPersona;
  setPersona: (p: ChefPersona) => void;
  mealType: MealType;
  setMealType: (m: MealType) => void;
  onConfirm: () => void;
  onCancel: () => void;
  onDonate: () => void;
}

const IngredientEditor: React.FC<IngredientEditorProps> = ({
  ingredients, setIngredients, healthFilter, setHealthFilter, persona, setPersona, mealType, setMealType, onConfirm, onCancel, onDonate
}) => {
  const [newIngName, setNewIngName] = useState('');
  const [openFreshnessDropdown, setOpenFreshnessDropdown] = useState<number | null>(null);
  const [isScanningSingleItem, setIsScanningSingleItem] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const toggleSelection = (index: number) => {
    const newIngredients = [...ingredients];
    newIngredients[index].selected = !newIngredients[index].selected;
    setIngredients(newIngredients);
  };

  const updateFreshness = (index: number, freshness: Freshness) => {
    const newIngredients = [...ingredients];
    newIngredients[index].freshness = freshness;
    setIngredients(newIngredients);
    setOpenFreshnessDropdown(null);
  };

  // Delete ingredient permanently
  const deleteIngredient = (index: number) => {
    const newIngredients = ingredients.filter((_, i) => i !== index);
    setIngredients(newIngredients);
  };

  // Scan single item with CAMERA (direct, no gallery)
  const handleScanSingleItem = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
      cameraInputRef.current.click();
    }
  };

  // Upload from GALLERY
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const handleGalleryUpload = () => {
    if (galleryInputRef.current) {
      galleryInputRef.current.value = '';
      galleryInputRef.current.click();
    }
  };

  const handleSingleItemCapture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanningSingleItem(true);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        try {
          const detected = await analyzeImageForIngredients(base64String);
          if (detected && detected.length > 0) {
            // Add only newly detected items (avoid duplicates)
            const existingNames = ingredients.map(i => i.name.toLowerCase());
            const newItems = detected.filter(d => !existingNames.includes(d.name.toLowerCase()));
            setIngredients([...ingredients, ...newItems]);

            if (newItems.length > 0) {
              alert(`✅ Added ${newItems.length} new item(s): ${newItems.map(i => i.name).join(', ')}`);
            } else {
              alert("🔄 These items are already in your list!");
            }
          } else {
            alert("🤔 Couldn't detect any items. Try a clearer photo or add manually!");
          }
        } catch (error) {
          alert("📸 Failed to scan item. Please try again or add manually!");
        }
        setIsScanningSingleItem(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      setIsScanningSingleItem(false);
      alert("📸 Failed to process image. Please try again!");
    }
  };

  const addIngredient = () => {
    if (!newIngName.trim()) return;
    const newIng: Ingredient = {
      name: newIngName,
      category: Category.PANTRY,
      quantityEstimate: '1 unit',
      freshness: Freshness.FRESH,
      selected: true
    };
    setIngredients([...ingredients, newIng]);
    setNewIngName('');
  };

  const getFreshnessColor = (freshness: Freshness) => {
    switch (freshness) {
      case Freshness.USE_SOON: return 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10';
      case Freshness.SPOILING: return 'text-red-400 border-red-500/30 bg-red-500/10';
      default: return 'text-green-400 border-green-500/30 bg-green-500/10';
    }
  };

  const getFreshnessIcon = (freshness: Freshness) => {
    switch (freshness) {
      case Freshness.USE_SOON: return <AlertTriangle size={10} />;
      case Freshness.SPOILING: return <AlertCircle size={10} />;
      default: return <Leaf size={10} />;
    }
  };

  const freshnessOptions: { value: Freshness; label: string; color: string }[] = [
    { value: Freshness.FRESH, label: 'Fresh', color: 'text-green-400 bg-green-500/20 hover:bg-green-500/30' },
    { value: Freshness.USE_SOON, label: 'Use Soon', color: 'text-yellow-400 bg-yellow-500/20 hover:bg-yellow-500/30' },
    { value: Freshness.SPOILING, label: 'Spoiling', color: 'text-red-400 bg-red-500/20 hover:bg-red-500/30' },
  ];

  const healthOptions: HealthFilter[] = [
    'None', 'Diabetic Friendly', 'Heart Healthy (Low Oil)', 'High Protein', 'Vegan', 'Jain (No Onion/Garlic)'
  ];

  const personas: { id: ChefPersona; icon: string; label: string }[] = [
    { id: 'Professional', icon: '👨‍🍳', label: 'Pro Chef' },
    { id: 'Desi Dadi', icon: '👵', label: 'Desi Dadi' },
    { id: 'Hostel Bro', icon: '🕶️', label: 'Hostel Bro' },
    { id: 'Regional Expert', icon: '🥘', label: 'Regional' },
    { id: 'Budget Cook', icon: '💰', label: 'Budget' },
    { id: 'Ayurvedic Healer', icon: '🌿', label: 'Ayurvedic' },
  ];

  const mealTypes: { id: MealType; icon: React.ReactNode; label: string; color: string }[] = [
    { id: 'Any', icon: <Utensils size={16} />, label: 'Any Meal', color: 'from-slate-500 to-slate-600' },
    { id: 'Breakfast', icon: <Sun size={16} />, label: 'Breakfast', color: 'from-amber-400 to-orange-500' },
    { id: 'Lunch', icon: <Utensils size={16} />, label: 'Lunch', color: 'from-green-400 to-emerald-600' },
    { id: 'Dinner', icon: <Moon size={16} />, label: 'Dinner', color: 'from-indigo-400 to-purple-600' },
    { id: 'Snacks', icon: <Cookie size={16} />, label: 'Snacks', color: 'from-pink-400 to-rose-500' },
  ];

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white">Kitchen Inventory</h2>
          <p className="text-slate-400 text-sm">Review your items</p>
        </div>
        <button
          onClick={onDonate}
          className="bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 text-purple-300 p-2 rounded-full transition-colors flex items-center gap-1 px-3 text-xs font-bold"
        >
          <Gift size={14} /> Donate
        </button>
      </div>

      {/* Manual Add Input with Camera Scan and Gallery Upload */}
      <div className="flex gap-2 mb-4">
        {/* Hidden camera input for single item scan (CAMERA ONLY) */}
        <input
          type="file"
          ref={cameraInputRef}
          onChange={handleSingleItemCapture}
          accept="image/*"
          capture="environment"
          className="hidden"
        />

        {/* Hidden gallery input for image upload (GALLERY ONLY - no capture attribute) */}
        <input
          type="file"
          ref={galleryInputRef}
          onChange={handleSingleItemCapture}
          accept="image/*"
          className="hidden"
        />

        {/* Camera button - Direct camera access */}
        <button
          onClick={handleScanSingleItem}
          disabled={isScanningSingleItem}
          className={`bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white p-2 rounded-lg border border-emerald-500/50 flex items-center gap-1 transition-all ${isScanningSingleItem ? 'opacity-50 cursor-wait' : ''}`}
          title="📸 Take photo with camera"
        >
          <Camera size={18} className={isScanningSingleItem ? 'animate-pulse' : ''} />
        </button>

        {/* Gallery button - Upload from gallery */}
        <button
          onClick={handleGalleryUpload}
          disabled={isScanningSingleItem}
          className={`bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white p-2 rounded-lg border border-purple-500/50 flex items-center gap-1 transition-all ${isScanningSingleItem ? 'opacity-50 cursor-wait' : ''}`}
          title="🖼️ Upload from gallery"
        >
          <Upload size={18} className={isScanningSingleItem ? 'animate-pulse' : ''} />
        </button>

        <input
          type="text"
          value={newIngName}
          onChange={(e) => setNewIngName(e.target.value)}
          placeholder="Add item manually"
          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500"
          onKeyDown={(e) => e.key === 'Enter' && addIngredient()}
        />
        <button
          onClick={addIngredient}
          className="bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-lg border border-slate-700"
          title="Add manually"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Ingredient List */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-96 pr-1" style={{ scrollbarWidth: 'thin', scrollbarColor: '#22c55e #1e293b' }}>
        {ingredients.length === 0 ? (
          <div className="text-center py-10 text-slate-500">
            No ingredients detected. Add manually or scan again.
          </div>
        ) : (
          <>
            {/* Confirmed Ingredients Section */}
            {ingredients.filter(item => !item.isSuggested).length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs font-bold text-green-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Check size={12} /> Confirmed Ingredients
                </h4>
                <div className="space-y-2">
                  {ingredients.filter(item => !item.isSuggested).map((item, idx) => {
                    const actualIdx = ingredients.indexOf(item);
                    return (
                      <div
                        key={actualIdx}
                        onClick={() => toggleSelection(actualIdx)}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all cursor-pointer ${item.selected
                          ? 'glass-card border-green-500/50 shadow-md shadow-black/20'
                          : 'glass-card border-slate-700/30 opacity-60'
                          }`}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div
                            onClick={() => toggleSelection(actualIdx)}
                            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${item.selected ? 'bg-green-500 border-green-500' : 'border-slate-600'
                              }`}>
                            {item.selected && <Check size={12} className="text-white" />}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-slate-200 flex items-center gap-2">
                              {item.name}
                            </h3>
                            <div className="flex gap-2 text-xs mt-0.5">
                              <span className="text-slate-500">{item.quantityEstimate}</span>
                            </div>
                          </div>

                          {/* Freshness Dropdown */}
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenFreshnessDropdown(openFreshnessDropdown === actualIdx ? null : actualIdx);
                              }}
                              className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-lg border uppercase tracking-wider font-bold transition-all ${getFreshnessColor(item.freshness)} hover:opacity-80`}
                            >
                              {getFreshnessIcon(item.freshness)}
                              {item.freshness}
                              <ChevronDown size={10} className={`transition-transform ${openFreshnessDropdown === actualIdx ? 'rotate-180' : ''}`} />
                            </button>

                            {openFreshnessDropdown === actualIdx && (
                              <div className="absolute right-0 top-full mt-1 z-20 bg-slate-900 border border-slate-700 rounded-lg shadow-xl overflow-hidden min-w-[100px]">
                                {freshnessOptions.map((option) => (
                                  <button
                                    key={option.value}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateFreshness(actualIdx, option.value);
                                    }}
                                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors ${option.color} ${item.freshness === option.value ? 'bg-opacity-40' : ''}`}
                                  >
                                    {getFreshnessIcon(option.value)}
                                    {option.label}
                                    {item.freshness === option.value && <Check size={10} className="ml-auto" />}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {item.selected && (
                            <button
                              className="text-slate-500 hover:text-amber-400 ml-1"
                              onClick={(e) => { e.stopPropagation(); toggleSelection(actualIdx); }}
                              title="Deselect"
                            >
                              <X size={16} />
                            </button>
                          )}

                          {/* Delete permanently button */}
                          <button
                            className="text-slate-500 hover:text-red-500 ml-1"
                            onClick={(e) => { e.stopPropagation(); deleteIngredient(actualIdx); }}
                            title="Delete permanently"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Suggested Ingredients Section */}
            {ingredients.filter(item => item.isSuggested).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertCircle size={12} /> AI Suggestions - Please Confirm
                </h4>
                <div className="space-y-2">
                  {ingredients.filter(item => item.isSuggested).map((item, idx) => {
                    const actualIdx = ingredients.indexOf(item);
                    const confidence = item.confidenceScore || 0;
                    const confidencePercent = Math.round(confidence * 100);

                    return (
                      <div
                        key={actualIdx}
                        className="glass-card border-amber-500/30 p-3 rounded-xl"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium text-amber-200">{item.name}</h3>
                              <span className="text-[9px] px-1.5 py-0.5 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30 font-bold">
                                {confidencePercent}% confident
                              </span>
                            </div>
                            {item.reasoning && (
                              <p className="text-xs text-slate-400 italic mb-2">
                                💡 {item.reasoning}
                              </p>
                            )}
                            <div className="flex gap-2 text-xs">
                              <span className="text-slate-500">{item.quantityEstimate}</span>
                            </div>
                          </div>
                        </div>

                        {/* Confirmation Buttons */}
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => {
                              const newIngredients = [...ingredients];
                              newIngredients[actualIdx].isSuggested = false;
                              newIngredients[actualIdx].selected = true;
                              setIngredients(newIngredients);
                            }}
                            className="flex-1 py-1.5 px-3 bg-green-500/20 hover:bg-green-500/30 text-green-300 text-xs font-medium rounded-lg border border-green-500/30 transition-colors flex items-center justify-center gap-1"
                          >
                            <Check size={12} /> Yes, add it
                          </button>
                          <button
                            onClick={() => {
                              const newIngredients = ingredients.filter((_, i) => i !== actualIdx);
                              setIngredients(newIngredients);
                            }}
                            className="flex-1 py-1.5 px-3 bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-medium rounded-lg border border-red-500/30 transition-colors flex items-center justify-center gap-1"
                          >
                            <X size={12} /> No, remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls Overlay */}
      <div className="fixed bottom-0 left-0 right-0 p-4 pt-8 bg-slate-950 border-t border-slate-800/50 z-20">
        <div className="max-w-md mx-auto flex flex-col gap-3 max-h-[50vh] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: '#64748b #1e293b' }}>

          {/* Meal Type Selector */}
          <div className="glass-card p-2 rounded-xl">
            <div className="flex items-center gap-2 text-amber-400 mb-2 text-xs font-bold uppercase tracking-wider px-1">
              <Utensils size={12} /> Meal Type
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#f59e0b #1e293b' }}>
              {mealTypes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMealType(m.id)}
                  className={`flex flex-col items-center py-2 px-3 rounded-lg transition-all border flex-shrink-0 min-w-[60px] ${mealType === m.id
                    ? `bg-gradient-to-br ${m.color} border-white/30 text-white shadow-lg`
                    : 'border-transparent text-slate-400 hover:bg-white/5'
                    }`}
                >
                  <span className="mb-0.5">{m.icon}</span>
                  <span className="text-[8px] font-bold uppercase tracking-wider whitespace-nowrap">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Persona Selector */}
          <div className="glass-card p-2 rounded-xl">
            <div className="flex items-center gap-2 text-purple-400 mb-2 text-xs font-bold uppercase tracking-wider px-1">
              👨‍🍳 Chef Style
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#a855f7 #1e293b' }}>
              {personas.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPersona(p.id)}
                  className={`flex flex-col items-center py-2 px-3 rounded-lg transition-all border flex-shrink-0 min-w-[70px] ${persona === p.id
                    ? 'bg-white/10 border-primary-500/50 text-white shadow-lg'
                    : 'border-transparent text-slate-500 hover:bg-white/5'
                    }`}
                >
                  <span className="text-lg mb-0.5">{p.icon}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Health Filter Selector */}
          <div className="glass-card p-3 rounded-xl">
            <div className="flex items-center gap-2 text-primary-400 mb-2 text-xs font-bold uppercase tracking-wider">
              <Heart size={12} /> Dietary Preference
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#f97316 #1e293b' }}>
              {healthOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setHealthFilter(opt)}
                  className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border flex-shrink-0 ${healthFilter === opt
                    ? 'bg-primary-600 text-white border-primary-500'
                    : 'bg-white/5 text-slate-400 border-transparent hover:bg-white/10'
                    }`}
                >
                  {opt === 'None' ? 'Standard' : opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="w-1/3 py-3.5 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition-colors"
            >
              Retake
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-primary-600 to-orange-600 text-white font-semibold hover:from-primary-500 hover:to-orange-500 shadow-lg shadow-orange-900/30 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              Generate Recipes <Sparkles size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IngredientEditor;
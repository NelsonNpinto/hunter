import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gem } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApi } from '../../hooks/useApi';
import FilterBar from '../../components/common/FilterBar';

export default function ProductsList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const { data: categoriesData } = useApi('/products/categories');
  
  const { data: productsData, loading } = useApi('/products', { 
    search: searchQuery || undefined,
    category: categoryFilter || undefined 
  });

  useEffect(() => { document.title = 'Products — StackLogix Sales Manager'; }, []);

  const products = Array.isArray(productsData?.items) ? productsData.items : [];
  const categories = Array.isArray(categoriesData) ? categoriesData : [];
  
  const filterConfig = [
    { key: 'category', label: 'Category', options: categories.map((category) => ({ value: category, label: category })) }
  ];

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Product Catalog</h1>
      </div>

      <FilterBar
        filters={filterConfig}
        values={{ category: categoryFilter }}
        onChange={(f) => setCategoryFilter(f.category)}
        onSearch={(s) => setSearchQuery(s)}
        placeholder="Search design no, collection, or code..."
      />

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => <div key={i} className="h-52 rounded-lg bg-shimmer animate-shimmer" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="py-16 text-center text-stone-400 font-sans text-sm">
          No products found matching your filters.
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.04 } } }}
        >
          {products.map((product) => (
            <motion.div
              key={product.product_id}
              variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] } } }}
              onClick={() => navigate(`/products/${product.product_id}`)}
              className="bg-white border border-default rounded-lg shadow-sm hover:shadow-card hover:border-gold transition-all duration-200 cursor-pointer overflow-hidden flex flex-col group"
            >
              {/* Image */}
              <div className="aspect-square bg-surface-muted flex flex-col items-center justify-center text-stone-400 group-hover:bg-gold-subtle group-hover:text-gold transition-colors relative">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.product_name} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <>
                    <Gem size={26} className="mb-2" />
                    <span className="text-[10px] font-sans uppercase tracking-widest opacity-40">No Image</span>
                  </>
                )}
                {product.is_active != null && !product.is_active && (
                  <div className="absolute top-1.5 right-1.5 bg-danger-bg text-danger text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest">Inactive</div>
                )}
              </div>
              
              <div className="p-3 flex-1 flex flex-col">
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {product.category && <span className="text-[9px] font-sans font-medium uppercase tracking-widest text-stone-500">{product.category}</span>}
                  {product.occasion && <span className="text-[9px] font-sans text-stone-400">· {product.occasion}</span>}
                  {product.gender && <span className="text-[9px] font-sans text-stone-400">· {product.gender}</span>}
                </div>
                <h3 className="font-sans font-semibold text-stone-800 text-sm leading-tight truncate group-hover:text-gold transition-colors">
                  {product.product_name}
                </h3>
                <p className="text-[10px] text-stone-400 truncate mt-0.5 font-mono">{product.design_code || '—'}</p>
                <div className="mt-auto pt-2 border-t border-stone-100 text-[10px] font-sans text-stone-400 uppercase tracking-widest">
                  {product.product_type || 'Standard'}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

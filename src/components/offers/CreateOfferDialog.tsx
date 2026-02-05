import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Gift, Users, Calendar, Layers, ChevronDown, ChevronUp, Plus, Package } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Product, Branch } from '@/types/database';
import { ProductOffer, ProductOfferWithDetails } from '@/types/productOffer';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface CreateOfferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  editOffer?: ProductOffer | null;
}

const CreateOfferDialog: React.FC<CreateOfferDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
  editOffer,
}) => {
  const { t, dir } = useLanguage();
  const { workerId, role } = useAuth();
  const isAdmin = role === 'admin';

  const [products, setProducts] = useState<Product[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [existingOffers, setExistingOffers] = useState<ProductOfferWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('offer');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saveAndAddNew, setSaveAndAddNew] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    product_id: '',
    name: '',
    description: '',
    min_quantity: 1,
    max_quantity: null as number | null,
    min_quantity_unit: 'piece' as 'box' | 'piece',
    gift_quantity: 1,
    gift_quantity_unit: 'piece' as 'box' | 'piece',
    gift_type: 'same_product' as string,
    gift_product_id: null as string | null,
    discount_percentage: null as number | null,
    worker_reward_type: 'none' as string,
    worker_reward_amount: 0,
    is_stackable: false,
    is_auto_apply: true,
    start_date: '',
    end_date: '',
    is_active: true,
    priority: 0,
    branch_id: null as string | null,
  });

  useEffect(() => {
    if (open) {
      fetchProducts();
      if (isAdmin) fetchBranches();
      
      if (editOffer) {
        setFormData({
          product_id: editOffer.product_id,
          name: editOffer.name,
          description: editOffer.description || '',
          min_quantity: editOffer.min_quantity,
          max_quantity: editOffer.max_quantity,
          min_quantity_unit: (editOffer.min_quantity_unit || 'piece') as 'box' | 'piece',
          gift_quantity: editOffer.gift_quantity,
          gift_quantity_unit: (editOffer.gift_quantity_unit || 'piece') as 'box' | 'piece',
          gift_type: editOffer.gift_type,
          gift_product_id: editOffer.gift_product_id,
          discount_percentage: editOffer.discount_percentage,
          worker_reward_type: editOffer.worker_reward_type,
          worker_reward_amount: editOffer.worker_reward_amount,
          is_stackable: editOffer.is_stackable,
          is_auto_apply: editOffer.is_auto_apply,
          start_date: editOffer.start_date || '',
          end_date: editOffer.end_date || '',
          is_active: editOffer.is_active,
          priority: editOffer.priority,
          branch_id: editOffer.branch_id,
        });
      } else {
        resetForm();
      }
    }
  }, [open, editOffer]);

  const resetForm = (keepProduct = false) => {
    const productId = keepProduct ? formData.product_id : '';
    setFormData({
      product_id: productId,
      name: '',
      description: '',
      min_quantity: 1,
      max_quantity: null,
      min_quantity_unit: 'piece',
      gift_quantity: 1,
      gift_quantity_unit: 'piece',
      gift_type: 'same_product',
      gift_product_id: null,
      discount_percentage: null,
      worker_reward_type: 'none',
      worker_reward_amount: 0,
      is_stackable: false,
      is_auto_apply: true,
      start_date: '',
      end_date: '',
      is_active: true,
      priority: 0,
      branch_id: null,
    });
    setActiveTab('offer');
    setShowAdvanced(false);
    setSaveAndAddNew(false);
  };

  // Fetch existing offers for selected product
  const fetchExistingOffers = async (productId: string) => {
    if (!productId) {
      setExistingOffers([]);
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('product_offers')
        .select(`
          *,
          product:products!product_offers_product_id_fkey(id, name),
          gift_product:products!product_offers_gift_product_id_fkey(id, name)
        `)
        .eq('product_id', productId)
        .eq('is_active', true)
        .order('min_quantity', { ascending: true });

      if (error) throw error;
      setExistingOffers((data || []).filter(o => o.id !== editOffer?.id));
    } catch (error) {
      console.error('Error fetching existing offers:', error);
    }
  };

  // Update existing offers when product changes
  useEffect(() => {
    if (formData.product_id) {
      fetchExistingOffers(formData.product_id);
    } else {
      setExistingOffers([]);
    }
  }, [formData.product_id, editOffer?.id]);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('name');
    setProducts(data || []);
  };

  const fetchBranches = async () => {
    const { data } = await supabase
      .from('branches')
      .select('*')
      .eq('is_active', true)
      .order('name');
    setBranches(data || []);
  };

  // Get product name for default offer name
  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || '';
  };

  // Get final offer name (custom name or product name)
  const getFinalOfferName = () => {
    if (formData.name.trim()) {
      return formData.name.trim();
    }
    return `${t('offers.offer_on')} ${getProductName(formData.product_id)}`;
  };

  const handleSubmit = async (e: React.FormEvent, addAnother = false) => {
    e.preventDefault();

    if (!formData.product_id) {
      toast.error(t('offers.select_product'));
      return;
    }

    setIsLoading(true);
    try {
      const baseData = {
        ...formData,
        name: getFinalOfferName(),
        description: formData.description.trim() || null,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      };

      if (editOffer) {
        // Don't include created_by when updating
        const { error } = await supabase
          .from('product_offers')
          .update(baseData)
          .eq('id', editOffer.id);
        if (error) throw error;
        toast.success(t('offers.updated'));
        onSuccess();
        onOpenChange(false);
      } else {
        // Include created_by only when creating new offer
        const { error } = await supabase
          .from('product_offers')
          .insert({ ...baseData, created_by: workerId });
        if (error) throw error;
        toast.success(t('offers.created'));
        
        if (addAnother) {
          // Reset form but keep the same product selected
          resetForm(true);
          // Refresh existing offers for the product
          fetchExistingOffers(formData.product_id);
          onSuccess();
        } else {
          onSuccess();
          onOpenChange(false);
        }
      }
    } catch (error: any) {
      console.error('Error saving offer:', error);
      toast.error(error.message || t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  const getUnitLabel = (unit: string) => {
    return unit === 'box' ? t('offers.unit_box') : t('offers.unit_piece');
  };

  const getGiftText = (offer: ProductOfferWithDetails) => {
    const unitLabel = getUnitLabel(offer.gift_quantity_unit || 'piece');
    if (offer.gift_type === 'same_product') {
      return `${offer.gift_quantity} ${unitLabel} ${t('common.free')}`;
    } else if (offer.gift_type === 'different_product' && offer.gift_product) {
      return `${offer.gift_quantity} ${unitLabel} ${offer.gift_product.name}`;
    } else if (offer.gift_type === 'discount') {
      return `${offer.discount_percentage}% ${t('offers.discount')}`;
    }
    return '';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0" dir={dir}>
        <DialogHeader className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-4 rounded-t-lg">
          <DialogTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5" />
            {editOffer ? t('offers.edit') : t('offers.create')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-3 mx-4 mt-2" style={{ width: 'calc(100% - 2rem)' }}>
              <TabsTrigger value="offer" className="text-xs">
                <Gift className="w-3 h-3 me-1" />
                {t('offers.offer_details')}
              </TabsTrigger>
              <TabsTrigger value="worker" className="text-xs">
                <Users className="w-3 h-3 me-1" />
                {t('offers.worker')}
              </TabsTrigger>
              <TabsTrigger value="settings" className="text-xs">
                <Layers className="w-3 h-3 me-1" />
                {t('offers.settings')}
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[400px] px-4 py-2">
              {/* Combined Offer Tab: Product, Condition, and Reward */}
              <TabsContent value="offer" className="space-y-4 mt-0">
                {/* Product Selection */}
                <div className="space-y-2">
                  <Label>{t('offers.product')} *</Label>
                  <Select
                    value={formData.product_id}
                    onValueChange={(value) => setFormData({ ...formData, product_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('offers.select_product')} />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Existing Offers on this Product */}
                {existingOffers.length > 0 && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg space-y-2 border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-500" />
                      <Label className="text-sm font-medium text-blue-700 dark:text-blue-400">
                        {t('offers.existing_offers')}
                      </Label>
                      <Badge variant="secondary" className="text-xs">
                        {existingOffers.length}
                      </Badge>
                    </div>
                    <div className="space-y-1.5">
                      {existingOffers.map((offer, index) => (
                        <div 
                          key={offer.id} 
                          className="flex items-center justify-between text-xs p-2 bg-white dark:bg-background rounded border"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{t('offers.tier')} {index + 1}:</span>
                            <span className="font-medium">
                              {offer.min_quantity}
                              {offer.max_quantity ? `-${offer.max_quantity}` : '+'}
                              {' '}{getUnitLabel(offer.min_quantity_unit || 'piece')}
                            </span>
                          </div>
                          <Badge variant="outline" className="text-xs bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200">
                            → {getGiftText(offer)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity Condition */}
                <div className="p-3 bg-muted/50 rounded-lg space-y-3">
                  <Label className="text-sm font-medium">{t('offers.condition')}</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t('offers.min_quantity')}</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min={1}
                          value={formData.min_quantity}
                          onChange={(e) => setFormData({ ...formData, min_quantity: parseInt(e.target.value) || 1 })}
                          className="flex-1"
                        />
                        <Select
                          value={formData.min_quantity_unit}
                          onValueChange={(value: 'box' | 'piece') => setFormData({ ...formData, min_quantity_unit: value })}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="piece">{t('offers.unit_piece')}</SelectItem>
                            <SelectItem value="box">{t('offers.unit_box')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t('offers.max_quantity')}</Label>
                      <Input
                        type="number"
                        min={formData.min_quantity}
                        value={formData.max_quantity || ''}
                        onChange={(e) => setFormData({ ...formData, max_quantity: e.target.value ? parseInt(e.target.value) : null })}
                        placeholder={t('offers.unlimited')}
                      />
                    </div>
                  </div>
                </div>

                {/* Gift/Reward */}
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg space-y-3">
                  <Label className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    {t('offers.get')}
                  </Label>
                  
                  <div className="space-y-3">
                    <Select
                      value={formData.gift_type}
                      onValueChange={(value: 'same_product' | 'different_product' | 'discount') => 
                        setFormData({ ...formData, gift_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="same_product">{t('offers.same_product')}</SelectItem>
                        <SelectItem value="different_product">{t('offers.different_product')}</SelectItem>
                        <SelectItem value="discount">{t('offers.discount_type')}</SelectItem>
                      </SelectContent>
                    </Select>

                    {formData.gift_type === 'same_product' && (
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min={0}
                          value={formData.gift_quantity}
                          onChange={(e) => setFormData({ ...formData, gift_quantity: parseInt(e.target.value) || 0 })}
                          className="flex-1"
                          placeholder={t('offers.gift_quantity')}
                        />
                        <Select
                          value={formData.gift_quantity_unit}
                          onValueChange={(value: 'box' | 'piece') => setFormData({ ...formData, gift_quantity_unit: value })}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="piece">{t('offers.unit_piece')}</SelectItem>
                            <SelectItem value="box">{t('offers.unit_box')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {formData.gift_type === 'different_product' && (
                      <>
                        <Select
                          value={formData.gift_product_id || ''}
                          onValueChange={(value) => setFormData({ ...formData, gift_product_id: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('offers.gift_product')} />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((product) => (
                              <SelectItem key={product.id} value={product.id}>
                                {product.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            min={0}
                            value={formData.gift_quantity}
                            onChange={(e) => setFormData({ ...formData, gift_quantity: parseInt(e.target.value) || 0 })}
                            className="flex-1"
                            placeholder={t('offers.gift_quantity')}
                          />
                          <Select
                            value={formData.gift_quantity_unit}
                            onValueChange={(value: 'box' | 'piece') => setFormData({ ...formData, gift_quantity_unit: value })}
                          >
                            <SelectTrigger className="w-24">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="piece">{t('offers.unit_piece')}</SelectItem>
                              <SelectItem value="box">{t('offers.unit_box')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                    {formData.gift_type === 'discount' && (
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={formData.discount_percentage || ''}
                        onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value ? parseFloat(e.target.value) : null })}
                        placeholder={t('offers.discount_percentage')}
                      />
                    )}
                  </div>
                </div>

                {/* Advanced Options (Collapsible) */}
                <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="w-full justify-between">
                      <span className="text-xs text-muted-foreground">{t('offers.advanced_options')}</span>
                      {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-3 pt-2">
                    <div className="space-y-2">
                      <Label className="text-xs">{t('offers.custom_name')}</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder={formData.product_id ? getProductName(formData.product_id) : t('offers.name_placeholder')}
                      />
                      <p className="text-xs text-muted-foreground">{t('offers.name_hint')}</p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs">{t('offers.description')}</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder={t('offers.description_placeholder')}
                        rows={2}
                      />
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </TabsContent>

              {/* Worker Reward Tab */}
              <TabsContent value="worker" className="space-y-4 mt-0">
                <div className="space-y-2">
                  <Label>{t('offers.worker_reward_type')}</Label>
                  <Select
                    value={formData.worker_reward_type}
                    onValueChange={(value: 'fixed' | 'percentage' | 'none') => 
                      setFormData({ ...formData, worker_reward_type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('offers.no_reward')}</SelectItem>
                      <SelectItem value="fixed">{t('offers.fixed_amount')}</SelectItem>
                      <SelectItem value="percentage">{t('offers.percentage')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.worker_reward_type !== 'none' && (
                  <div className="space-y-2">
                    <Label>
                      {formData.worker_reward_type === 'fixed' 
                        ? t('offers.reward_amount') 
                        : t('offers.reward_percentage')}
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={formData.worker_reward_amount}
                      onChange={(e) => setFormData({ ...formData, worker_reward_amount: parseFloat(e.target.value) || 0 })}
                      placeholder={formData.worker_reward_type === 'fixed' ? '500 DZD' : '2%'}
                    />
                  </div>
                )}
              </TabsContent>

              {/* Settings Tab */}
              <TabsContent value="settings" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {t('offers.start_date')}
                    </Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {t('offers.end_date')}
                    </Label>
                    <Input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t('offers.priority')}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                  />
                  <p className="text-xs text-muted-foreground">{t('offers.priority_hint')}</p>
                </div>

                {isAdmin && branches.length > 0 && (
                  <div className="space-y-2">
                    <Label>{t('offers.branch')}</Label>
                    <Select
                      value={formData.branch_id || 'all'}
                      onValueChange={(value) => setFormData({ ...formData, branch_id: value === 'all' ? null : value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t('offers.all_branches')}</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>{t('offers.is_stackable')}</Label>
                      <p className="text-xs text-muted-foreground">{t('offers.stackable_hint')}</p>
                    </div>
                    <Switch
                      checked={formData.is_stackable}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_stackable: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>{t('offers.is_auto_apply')}</Label>
                      <p className="text-xs text-muted-foreground">{t('offers.auto_apply_hint')}</p>
                    </div>
                    <Switch
                      checked={formData.is_auto_apply}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_auto_apply: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>{t('offers.is_active')}</Label>
                    </div>
                    <Switch
                      checked={formData.is_active}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                    />
                  </div>
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>

          <div className="p-4 border-t space-y-2">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 me-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                <>
                  <Gift className="w-4 h-4 me-2" />
                  {editOffer ? t('common.save') : t('offers.create')}
                </>
              )}
            </Button>
            
            {/* Save and Add Another Tier Button */}
            {!editOffer && formData.product_id && (
              <Button 
                type="button" 
                variant="outline" 
                className="w-full" 
                disabled={isLoading}
                onClick={(e) => handleSubmit(e, true)}
              >
                <Plus className="w-4 h-4 me-2" />
                {t('offers.save_and_add')}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateOfferDialog;

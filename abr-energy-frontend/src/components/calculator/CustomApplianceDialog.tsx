'use client';

import React, { useState } from 'react';
import { useLocale } from '@/i18n';
import type { SelectedAppliance, BuildingZoneKey } from './types';
import { resolveApplianceRepresentation } from './isometric/applianceRepresentation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface CustomApplianceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddCustom: (appliance: SelectedAppliance) => void;
}

let customCounter = 0;
function createCustomInstanceId(): string {
  customCounter += 1;
  return `custom-${customCounter}`;
}

export function CustomApplianceDialog({
  open,
  onOpenChange,
  onAddCustom,
}: CustomApplianceDialogProps) {
  const { t, isRTL } = useLocale();
  const [name, setName] = useState('');
  const [power, setPower] = useState('100');
  const [quantity, setQuantity] = useState('1');
  const [hours, setHours] = useState('4');
  const [zone, setZone] = useState<BuildingZoneKey>('living');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t('calculator.err_custom_name'));
      return;
    }
    const p = parseFloat(power);
    const q = parseInt(quantity, 10);
    const h = parseFloat(hours);

    if (isNaN(p) || p <= 0) {
      toast.error(t('calculator.err_power_gt_zero'));
      return;
    }
    if (isNaN(q) || q < 1) {
      toast.error(t('calculator.err_qty_min_one'));
      return;
    }
    if (isNaN(h) || h <= 0 || h > 24) {
      toast.error(t('calculator.err_hours_range'));
      return;
    }

    const rep = resolveApplianceRepresentation({
      name: name.trim(),
      preferredZone: zone,
    });

    const customApp: SelectedAppliance = {
      id: createCustomInstanceId(),
      name: name.trim(),
      categorySlug: 'other',
      categoryName: t('calculator.custom_other_category'),
      icon: rep.iconKey,
      power_w: p,
      quantity: q,
      usage_hours: h,
      zone: rep.zone,
      custom_power_allowed: true,
    };

    onAddCustom(customApp);
    toast.success(t('calculator.added_to_building_toast').replace('{name}', customApp.name));
    onOpenChange(false);
    setName('');
    setPower('100');
    setQuantity('1');
    setHours('4');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-foreground">
            {t('calculator.custom_dialog_title')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="custom-name">{t('calculator.custom_name_label')}</Label>
            <Input
              id="custom-name"
              placeholder={t('calculator.custom_name_placeholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="custom-power">{t('calculator.custom_power_label')}</Label>
              <Input
                id="custom-power"
                type="number"
                min="1"
                step="1"
                value={power}
                onChange={(e) => setPower(e.target.value)}
                className="font-mono text-xs"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custom-qty">{t('calculator.custom_qty_label')}</Label>
              <Input
                id="custom-qty"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="font-mono text-xs text-center"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="custom-hours">{t('calculator.custom_hours_label')}</Label>
              <Input
                id="custom-hours"
                type="number"
                min="0.1"
                max="24"
                step="0.1"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="font-mono text-xs text-center"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custom-zone">{t('calculator.custom_zone_label')}</Label>
              <Select value={zone} onValueChange={(val) => setZone(val as BuildingZoneKey)}>
                <SelectTrigger id="custom-zone" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="living">{t('calculator.zone_living')}</SelectItem>
                  <SelectItem value="kitchen">{t('calculator.zone_kitchen')}</SelectItem>
                  <SelectItem value="climate">{t('calculator.zone_climate')}</SelectItem>
                  <SelectItem value="utility">{t('calculator.zone_utility')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" size="sm" className="bg-primary text-primary-foreground hover:bg-brand-strong">
              {t('calculator.add_to_building')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

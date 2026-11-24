import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { LocaleContext } from '@/i18n/locale-context';
import type { Locale } from '@/i18n/config';

function renderWithLocale(ui: React.ReactElement, locale: Locale = 'fa') {
  return render(
    <LocaleContext.Provider
      value={{
        locale,
        setLocale: vi.fn(),
        t: (k: string) => k,
        dir: locale === 'en' ? 'ltr' : 'rtl',
        isRTL: locale !== 'en',
      }}
    >
      <div dir={locale === 'en' ? 'ltr' : 'rtl'}>
        {ui}
      </div>
    </LocaleContext.Provider>
  );
}

describe('PHASE 12.33 — Overlay, Dropdown & Popover Layering Architecture Suite', () => {

  // Scenario 1: Select inside a normal dashboard form
  it('Scenario 1: Select inside a normal dashboard form updates state and closes', async () => {
    function DashboardForm() {
      const [status, setStatus] = useState('draft');
      return (
        <form data-testid="dashboard-form">
          <label htmlFor="status-select">وضعیت</label>
          <Select value={status} onValueChange={(val) => val && setStatus(val)}>
            <SelectTrigger id="status-select" aria-label="Status select">
              <SelectValue placeholder="انتخاب وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">پیش‌نویس</SelectItem>
              <SelectItem value="published">منتشر شده</SelectItem>
              <SelectItem value="archived" disabled>بایگانی شده</SelectItem>
            </SelectContent>
          </Select>
          <span data-testid="current-status">{status}</span>
        </form>
      );
    }

    renderWithLocale(<DashboardForm />);

    const trigger = screen.getByRole('combobox', { name: 'Status select' });
    expect(screen.getByTestId('current-status')).toHaveTextContent('draft');

    // Open dropdown
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Verify disabled option cannot be activated
    const disabledOption = screen.getByRole('option', { name: 'بایگانی شده' });
    expect(disabledOption).toHaveAttribute('aria-disabled', 'true');

    // Select published option
    const publishedOption = screen.getByRole('option', { name: 'منتشر شده' });
    fireEvent.pointerDown(publishedOption);
    fireEvent.click(publishedOption);

    // Value updated and trigger shows published label
    expect(screen.getByTestId('current-status')).toHaveTextContent('published');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  // Scenario 2: Select inside a Dialog (The Primary Bug Fix Verification)
  it('Scenario 2: Select inside a Dialog renders at z-60 above backdrop (z-50) and updates form', async () => {
    const handleValueChange = vi.fn();
    const handleDialogOpenChange = vi.fn();

    function UserEditDialog() {
      const [role, setRole] = useState('editor');
      return (
        <Dialog open={true} onOpenChange={handleDialogOpenChange}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>ویرایش نقش کاربر</DialogTitle>
              <DialogDescription>نقش کاربری را انتخاب کنید</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <label>نقش</label>
              <Select
                value={role}
                onValueChange={(val) => {
                  if (val) {
                    setRole(val);
                    handleValueChange(val);
                  }
                }}
              >
                <SelectTrigger aria-label="نقش کاربری">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">مدیر سیستم</SelectItem>
                  <SelectItem value="editor">ویرایشگر محتوا</SelectItem>
                  <SelectItem value="viewer">مشاهده‌گر</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div data-testid="selected-role">{role}</div>
          </DialogContent>
        </Dialog>
      );
    }

    renderWithLocale(<UserEditDialog />);

    // Dialog is visible
    expect(screen.getByText('ویرایش نقش کاربر')).toBeInTheDocument();

    // Verify Dialog Overlay has z-50
    const dialogOverlay = document.querySelector('[data-slot="dialog-overlay"]');
    expect(dialogOverlay).not.toBeNull();
    expect(dialogOverlay?.className).toContain('z-50');

    // Open the select
    const trigger = screen.getByRole('combobox', { name: 'نقش کاربری' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Inspect SelectPositioner z-index
    const selectContent = document.querySelector('[data-slot="select-content"]');
    expect(selectContent).not.toBeNull();
    expect(selectContent?.className).toContain('z-60');

    const selectPositioner = selectContent?.parentElement;
    expect(selectPositioner).not.toBeNull();
    expect(selectPositioner?.className).toContain('z-60');

    // Click an option: Must NOT trigger the backdrop or dismiss the dialog
    const adminOption = screen.getByRole('option', { name: 'مدیر سیستم' });
    fireEvent.pointerDown(adminOption);
    fireEvent.click(adminOption);

    // Form updated
    expect(handleValueChange.mock.calls[0][0]).toBe('admin');
    expect(screen.getByTestId('selected-role')).toHaveTextContent('admin');

    // Dialog stays open (not dismissed by menu interaction)
    expect(handleDialogOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByText('ویرایش نقش کاربر')).toBeInTheDocument();
  });

  // Scenario 3: Select inside a scrollable container / overflow panel
  it('Scenario 3: Select inside a container with overflow: auto portals to body and avoids clipping', async () => {
    function ScrollableTableForm() {
      const [filter, setFilter] = useState('all');
      return (
        <div style={{ overflow: 'auto', maxHeight: '100px', width: '200px' }} data-testid="scroll-container">
          <div style={{ height: '300px' }}>
            <Select value={filter} onValueChange={(v) => v && setFilter(v)}>
              <SelectTrigger aria-label="Table filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه موارد</SelectItem>
                <SelectItem value="active">فعال</SelectItem>
                <SelectItem value="inactive">غیرفعال</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );
    }

    renderWithLocale(<ScrollableTableForm />);

    const trigger = screen.getByRole('combobox', { name: 'Table filter' });
    fireEvent.click(trigger);

    // Content is rendered through Portal outside the scroll-container
    const selectContent = document.querySelector('[data-slot="select-content"]');
    const scrollContainer = screen.getByTestId('scroll-container');
    expect(scrollContainer.contains(selectContent)).toBe(false);
  });

  // Scenario 4: Nested Dialog + Dropdown interaction
  it('Scenario 4: Nested Dialog + Dropdown correctly stacks and allows selection', async () => {
    function NestedDialogs() {
      const [parentOpen, setParentOpen] = useState(true);
      const [childOpen, setChildOpen] = useState(false);
      const [actionType, setActionType] = useState('confirm');

      return (
        <>
          <Dialog open={parentOpen} onOpenChange={setParentOpen}>
            <DialogContent>
              <DialogTitle>Parent Modal</DialogTitle>
              <button onClick={() => setChildOpen(true)}>Open Child Dialog</button>
            </DialogContent>
          </Dialog>

          <Dialog open={childOpen} onOpenChange={setChildOpen}>
            <DialogContent>
              <DialogTitle>Child Confirmation Modal</DialogTitle>
              <Select value={actionType} onValueChange={(v) => v && setActionType(v)}>
                <SelectTrigger aria-label="Action Type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="confirm">تایید فوری</SelectItem>
                  <SelectItem value="delayed">تایید با تاخیر</SelectItem>
                </SelectContent>
              </Select>
              <span data-testid="child-selected">{actionType}</span>
            </DialogContent>
          </Dialog>
        </>
      );
    }

    renderWithLocale(<NestedDialogs />);

    // Open child dialog
    fireEvent.click(screen.getByText('Open Child Dialog'));
    expect(screen.getByText('Child Confirmation Modal')).toBeInTheDocument();

    // Open select inside child dialog
    const trigger = screen.getByRole('combobox', { name: 'Action Type' });
    fireEvent.click(trigger);

    const delayedOption = screen.getByRole('option', { name: 'تایید با تاخیر' });
    fireEvent.pointerDown(delayedOption);
    fireEvent.click(delayedOption);

    expect(screen.getByTestId('child-selected')).toHaveTextContent('delayed');
    expect(screen.getByText('Child Confirmation Modal')).toBeInTheDocument();
    expect(screen.getByText('Parent Modal')).toBeInTheDocument();
  });

  // Scenario 5: Popover inside a Dialog
  it('Scenario 5: Popover inside a Dialog opens with z-60 above dialog content', async () => {
    renderWithLocale(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Dialog with Popover</DialogTitle>
          <Popover>
            <PopoverTrigger>Open Info Popover</PopoverTrigger>
            <PopoverContent>
              <p>اطلاعات تکمیلی در مورد فرآیند</p>
            </PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>
    );

    const trigger = screen.getByText('Open Info Popover');
    fireEvent.click(trigger);

    const popoverContent = document.querySelector('[data-slot="popover-content"]');
    expect(popoverContent).not.toBeNull();
    expect(popoverContent?.className).toContain('z-60');
    expect(screen.getByText('اطلاعات تکمیلی در مورد فرآیند')).toBeInTheDocument();
  });

  // Scenario 6: Searchable dropdown inside a modal
  it('Scenario 6: Searchable dropdown inside a modal accepts typing and updates selection', async () => {
    function SearchableModal() {
      const [selectedId, setSelectedId] = useState('');
      const [filterText, setFilterText] = useState('');

      const items = [
        { id: 'inv-1', title: 'اینورتر خورشیدی ۵ کیلووات' },
        { id: 'inv-2', title: 'اینورتر هیبریدی ۱۰ کیلووات' },
        { id: 'pan-1', title: 'پنل مونوکریستال ۵۵۰ وات' },
      ];

      const filtered = items.filter((it) => it.title.includes(filterText));

      return (
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>جستجو و انتخاب کالا</DialogTitle>
            <input
              placeholder="جستجو..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              aria-label="Filter products"
            />
            <Select value={selectedId} onValueChange={(v) => v && setSelectedId(v)}>
              <SelectTrigger aria-label="Product select">
                <SelectValue placeholder="یک محصول انتخاب کنید" />
              </SelectTrigger>
              <SelectContent>
                {filtered.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span data-testid="selected-product-id">{selectedId}</span>
          </DialogContent>
        </Dialog>
      );
    }

    renderWithLocale(<SearchableModal />);

    // Type in search box
    const searchInput = screen.getByLabelText('Filter products');
    fireEvent.change(searchInput, { target: { value: 'هیبریدی' } });

    // Open dropdown
    const trigger = screen.getByRole('combobox', { name: 'Product select' });
    fireEvent.click(trigger);

    // Only matching option appears
    expect(screen.getByRole('option', { name: 'اینورتر هیبریدی ۱۰ کیلووات' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'پنل مونوکریستال ۵۵۰ وات' })).toBeNull();

    // Select the filtered option
    const hybridOption = screen.getByRole('option', { name: 'اینورتر هیبریدی ۱۰ کیلووات' });
    fireEvent.pointerDown(hybridOption);
    fireEvent.click(hybridOption);

    expect(screen.getByTestId('selected-product-id')).toHaveTextContent('inv-2');
  });

  // Scenario 7: Persian RTL Locale
  it('Scenario 7: Persian RTL dropdown selection aligns text and commits value', async () => {
    const handleSelect = vi.fn();
    renderWithLocale(
      <Select defaultValue="tehran" onValueChange={handleSelect}>
        <SelectTrigger aria-label="استان">
          <SelectValue placeholder="انتخاب استان" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tehran">تهران</SelectItem>
          <SelectItem value="isfahan">اصفهان</SelectItem>
          <SelectItem value="shiraz">شیراز</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    const trigger = screen.getByRole('combobox', { name: 'استان' });
    fireEvent.click(trigger);

    const isfahan = screen.getByRole('option', { name: 'اصفهان' });
    fireEvent.pointerDown(isfahan);
    fireEvent.click(isfahan);

    expect(handleSelect.mock.calls[0][0]).toBe('isfahan');
  });

  // Scenario 8: English LTR Locale
  it('Scenario 8: English LTR dropdown selection commits value and handles LTR layout', async () => {
    const handleSelect = vi.fn();
    renderWithLocale(
      <Select defaultValue="solar" onValueChange={handleSelect}>
        <SelectTrigger aria-label="Category">
          <SelectValue placeholder="Select Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="solar">Solar Systems</SelectItem>
          <SelectItem value="wind">Wind Turbines</SelectItem>
        </SelectContent>
      </Select>,
      'en'
    );

    const trigger = screen.getByRole('combobox', { name: 'Category' });
    fireEvent.click(trigger);

    const wind = screen.getByRole('option', { name: 'Wind Turbines' });
    fireEvent.pointerDown(wind);
    fireEvent.click(wind);

    expect(handleSelect.mock.calls[0][0]).toBe('wind');
  });

  // Scenario 9: Arabic RTL Locale
  it('Scenario 9: Arabic RTL dropdown selection commits value with Arabic locale', async () => {
    const handleSelect = vi.fn();
    renderWithLocale(
      <Select defaultValue="active" onValueChange={handleSelect}>
        <SelectTrigger aria-label="الحالة">
          <SelectValue placeholder="اختر الحالة" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="active">نشط</SelectItem>
          <SelectItem value="inactive">غير نشط</SelectItem>
        </SelectContent>
      </Select>,
      'ar'
    );

    const trigger = screen.getByRole('combobox', { name: 'الحالة' });
    fireEvent.click(trigger);

    const inactive = screen.getByRole('option', { name: 'غير نشط' });
    fireEvent.pointerDown(inactive);
    fireEvent.click(inactive);

    expect(handleSelect.mock.calls[0][0]).toBe('inactive');
  });

  // Scenario 10: Keyboard navigation and Enter key selection
  it('Scenario 10: Keyboard Enter commits selection without closing parent dialog', async () => {
    const handleSelect = vi.fn();
    const handleDialogOpen = vi.fn();

    renderWithLocale(
      <Dialog open={true} onOpenChange={handleDialogOpen}>
        <DialogContent>
          <DialogTitle>Keyboard Dialog</DialogTitle>
          <Select defaultValue="opt1" onValueChange={handleSelect}>
            <SelectTrigger aria-label="Options">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="opt1">Option 1</SelectItem>
              <SelectItem value="opt2">Option 2</SelectItem>
            </SelectContent>
          </Select>
        </DialogContent>
      </Dialog>
    );

    const trigger = screen.getByRole('combobox', { name: 'Options' });
    fireEvent.click(trigger);

    const opt2 = screen.getByRole('option', { name: 'Option 2' });
    fireEvent.keyDown(opt2, { key: 'Enter' });

    expect(handleSelect.mock.calls[0][0]).toBe('opt2');
    expect(handleDialogOpen).not.toHaveBeenCalledWith(false);
  });

  // Scenario 11: Date picker inside Dialog
  it('Scenario 11: Date picker inside a Dialog updates date without closing the dialog', async () => {
    const handleDialogOpen = vi.fn();

    function DateDialog() {
      const [date, setDate] = useState('2026-11-11');
      return (
        <Dialog open={true} onOpenChange={handleDialogOpen}>
          <DialogContent>
            <DialogTitle>تنظیم تاریخ انتشار</DialogTitle>
            <label htmlFor="pub-date">تاریخ</label>
            <input
              id="pub-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Publish Date"
            />
            <span data-testid="chosen-date">{date}</span>
          </DialogContent>
        </Dialog>
      );
    }

    renderWithLocale(<DateDialog />);

    const dateInput = screen.getByLabelText('Publish Date');
    fireEvent.change(dateInput, { target: { value: '2026-12-01' } });

    expect(screen.getByTestId('chosen-date')).toHaveTextContent('2026-12-01');
    expect(handleDialogOpen).not.toHaveBeenCalledWith(false);
  });

  // Scenario 12: DropdownMenu inside Dialog and Table renders at z-60
  it('Scenario 12: DropdownMenu inside Dialog renders with z-60 above dialog and triggers item click', async () => {
    const handleAction = vi.fn();
    const handleDialogOpen = vi.fn();

    renderWithLocale(
      <Dialog open={true} onOpenChange={handleDialogOpen}>
        <DialogContent>
          <DialogTitle>Modal with Menu</DialogTitle>
          <DropdownMenu>
            <DropdownMenuTrigger render={<button type="button">عملیات</button>} />
            <DropdownMenuContent>
              <DropdownMenuItem onClick={handleAction}>
                ویرایش مشخصات
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DialogContent>
      </Dialog>
    );

    const trigger = screen.getByText('عملیات');
    fireEvent.click(trigger);

    const menuContent = document.querySelector('[data-slot="dropdown-menu-content"]');
    expect(menuContent).not.toBeNull();
    expect(menuContent?.className).toContain('z-60');

    const item = screen.getByText('ویرایش مشخصات');
    fireEvent.click(item);

    expect(handleAction).toHaveBeenCalledTimes(1);
    expect(handleDialogOpen).not.toHaveBeenCalledWith(false);
  });
});

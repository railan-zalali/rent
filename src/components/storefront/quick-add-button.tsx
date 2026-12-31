"use client";

import * as React from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/providers/cart-provider";
import { useToast } from "@/components/ui/toast";

export interface QuickAddButtonProps {
  productId: string;
  sku: string;
  slug: string;
  name: string;
  unitPricePreview: string;
  depositPreview?: string;
  imageUrl?: string;
  isPlaceholderImage?: boolean;
  categoryName?: string;
  availableStock: number;
}

export function QuickAddButton({
  productId,
  sku,
  slug,
  name,
  unitPricePreview,
  depositPreview,
  imageUrl,
  isPlaceholderImage,
  categoryName,
  availableStock,
}: QuickAddButtonProps) {
  const { addItem, items } = useCart();
  const { success, warning } = useToast();
  const [justAdded, setJustAdded] = React.useState(false);

  const existingInCart = items.find((item) => item.productId === productId);
  const reachedLimit =
    availableStock <= 0 ||
    (existingInCart !== undefined && existingInCart.quantity >= availableStock);

  const handleQuickAdd = () => {
    if (availableStock <= 0) {
      warning("Stok belum tersedia", "Produk ini sedang tidak memiliki unit layak sewa.");
      return;
    }

    if (reachedLimit) {
      warning(
        "Batas stok tercapai",
        `Jumlah di keranjang sudah mencapai batas stok layak sewa (${availableStock} unit).`,
      );
      return;
    }

    addItem({
      productId,
      sku,
      slug,
      name,
      quantity: 1,
      unitPricePreview,
      depositPreview,
      imageUrl,
      isPlaceholderImage,
      categoryName,
      maxStockPreview: availableStock,
    });

    setJustAdded(true);
    success("Ditambahkan ke keranjang", `${name} masuk ke daftar sewa Anda.`);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <Button
      type="button"
      variant={justAdded ? "secondary" : "outline"}
      size="sm"
      disabled={availableStock <= 0}
      onClick={handleQuickAdd}
      aria-label={`Tambah cepat ${name} ke keranjang`}
      leftIcon={justAdded ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      className="shrink-0"
    >
      {justAdded ? "Masuk" : existingInCart ? `Tambah (${existingInCart.quantity})` : "Keranjang"}
    </Button>
  );
}

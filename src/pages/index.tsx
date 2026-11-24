"use client";

import { useState, useEffect, FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";

interface Product {
  id: number;
  title: string;
  image: string;
  price: number;
  description?: string;
  category?: string;
}

export default function Home() {
  const [productDetail, setProductDetail] = useState<number | null>(null);
  const [showProduct, setShowProduct] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const triggerToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // --- QUERIES (GET) ---
  const {
    data: ProductData,
    isError: isErrorProduct,
    isLoading: isLoadingProduct,
    isSuccess: isSuccessProduct,
  } = useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await fetch("https://fakestoreapi.com/products");
      if (!res.ok) {
        throw new Error("Gagal mengambil data produk");
      }
      return res.json();
    },
    enabled: showProduct,
  });

  const { data: ProductDetailData, isLoading: isLoadingDetail } =
    useQuery<Product>({
      queryKey: ["product", productDetail],
      queryFn: async () => {
        const res = await fetch(
          `https://fakestoreapi.com/products/${productDetail}`,
        );
        if (!res.ok) {
          throw new Error("Gagal mengambil detail produk");
        }
        return res.json();
      },
      enabled: productDetail !== null,
    });

  // --- MUTATIONS (POST, PUT, DELETE) ---

  // 1. CREATE (POST)
  const addProductMutation = useMutation({
    mutationFn: async (newProduct: Product) => {
      const res = await fetch("https://fakestoreapi.com/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newProduct),
      });

      if (!res.ok) {
        throw new Error("Gagal menambahkan produk");
      }
      return res.json();
    },
    onSuccess: (data) => {
      console.log("Produk ditambahkan:", data);
      setShowAddProduct(false);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      triggerToast("Produk berhasil ditambahkan!");
    },
    onError: (error) => {
      alert(error.message);
    },
  });

  // 2. UPDATE (PUT)
  const updateProductMutation = useMutation({
    mutationFn: async (updatedProduct: Product) => {
      const res = await fetch(
        `https://fakestoreapi.com/products/${updatedProduct.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatedProduct),
        },
      );

      if (!res.ok) {
        throw new Error("Gagal memperbarui produk");
      }
      return res.json();
    },
    onSuccess: (data) => {
      console.log("Produk diperbarui:", data);
      setEditingProduct(null);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      triggerToast("Produk berhasil diperbarui!");
    },
    onError: (error) => {
      alert(error.message);
    },
  });

  // 3. DELETE (DELETE)
  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`https://fakestoreapi.com/products/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Gagal menghapus produk");
      }
      return res.json();
    },
    onSuccess: (data) => {
      console.log("Produk dihapus:", data);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      triggerToast("Produk berhasil dihapus!");
    },
    onError: (error) => {
      alert(error.message);
    },
  });

  // --- EVENT HANDLERS ---

  const handleAddSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);

    const payload: Product = {
      id: Number(formData.get("id")),
      title: String(formData.get("title")),
      price: Number(formData.get("price")),
      description: String(formData.get("description")),
      category: String(formData.get("category")),
      image: String(formData.get("image")),
    };

    addProductMutation.mutate(payload);
  };

  const handleEditSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;

    const formData = new FormData(e.target as HTMLFormElement);

    const payload: Product = {
      id: editingProduct.id,
      title: String(formData.get("title")),
      price: Number(formData.get("price")),
      description: String(formData.get("description")),
      category: String(formData.get("category")),
      image: String(formData.get("image")),
    };

    updateProductMutation.mutate(payload);
  };

  const handleDelete = (id: number) => {
    if (confirm("Apakah Anda yakin ingin menghapus produk ini?")) {
      deleteProductMutation.mutate(id);
    }
  };

  useEffect(() => {
    if (isSuccessProduct) {
      triggerToast("Data produk berhasil dimuat!");
    }
  }, [isSuccessProduct]);

  return (
    <div className="relative min-h-screen">
      {/* Tombol Aksi Utama */}
      <div className="flex gap-3 p-5">
        {!showProduct && (
          <button
            className="rounded-2xl bg-green-400 px-4 py-2 font-medium text-white hover:bg-green-500"
            onClick={() => setShowProduct(true)}
          >
            Show Data
          </button>
        )}

        <button
          className="rounded-2xl bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700"
          onClick={() => setShowAddProduct(true)}
        >
          Add Product
        </button>
      </div>

      {/* Modal Tambah Produk (POST) */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-500/40 p-4">
          <div className="relative flex w-full max-w-md flex-col items-center rounded-xl bg-white p-6 shadow-xl">
            <button
              className="absolute right-4 top-3 font-bold text-gray-500 hover:cursor-pointer hover:text-blue-900"
              onClick={() => setShowAddProduct(false)}
            >
              X
            </button>
            <h2 className="mb-4 text-lg font-semibold">Tambah Produk Baru</h2>
            <form
              onSubmit={handleAddSubmit}
              className="flex w-full flex-col space-y-3"
            >
              <label htmlFor="id" className="flex flex-col text-sm">
                Product Id
                <input
                  type="number"
                  name="id"
                  id="id"
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="title" className="flex flex-col text-sm">
                Product title
                <input
                  type="text"
                  name="title"
                  id="title"
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="price" className="flex flex-col text-sm">
                Product price
                <input
                  type="number"
                  step="any"
                  name="price"
                  id="price"
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="description" className="flex flex-col text-sm">
                Product description
                <input
                  type="text"
                  name="description"
                  id="description"
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="category" className="flex flex-col text-sm">
                Product category
                <input
                  type="text"
                  name="category"
                  id="category"
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="image" className="flex flex-col text-sm">
                Product image
                <input
                  type="url"
                  name="image"
                  id="image"
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <button
                disabled={addProductMutation.isPending}
                className="w-full rounded-2xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:bg-gray-400"
                type="submit"
              >
                {addProductMutation.isPending ? "Menyimpan..." : "Submit"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Produk (PUT) */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-500/40 p-4">
          <div className="relative flex w-full max-w-md flex-col items-center rounded-xl bg-white p-6 shadow-xl">
            <button
              className="absolute right-4 top-3 font-bold text-gray-500 hover:cursor-pointer hover:text-blue-900"
              onClick={() => setEditingProduct(null)}
            >
              X
            </button>
            <h2 className="mb-4 text-lg font-semibold">
              Edit Produk #{editingProduct.id}
            </h2>
            <form
              onSubmit={handleEditSubmit}
              className="flex w-full flex-col space-y-3"
            >
              <label htmlFor="edit-title" className="flex flex-col text-sm">
                Product title
                <input
                  type="text"
                  name="title"
                  id="edit-title"
                  defaultValue={editingProduct.title}
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="edit-price" className="flex flex-col text-sm">
                Product price
                <input
                  type="number"
                  step="any"
                  name="price"
                  id="edit-price"
                  defaultValue={editingProduct.price}
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label
                htmlFor="edit-description"
                className="flex flex-col text-sm"
              >
                Product description
                <input
                  type="text"
                  name="description"
                  id="edit-description"
                  defaultValue={editingProduct.description}
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="edit-category" className="flex flex-col text-sm">
                Product category
                <input
                  type="text"
                  name="category"
                  id="edit-category"
                  defaultValue={editingProduct.category}
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <label htmlFor="edit-image" className="flex flex-col text-sm">
                Product image
                <input
                  type="url"
                  name="image"
                  id="edit-image"
                  defaultValue={editingProduct.image}
                  required
                  className="w-full rounded-lg border px-2 py-1.5 focus:border-amber-400"
                />
              </label>
              <button
                disabled={updateProductMutation.isPending}
                className="w-full rounded-2xl bg-amber-500 px-4 py-2 text-white hover:bg-amber-600 disabled:bg-gray-400"
                type="submit"
              >
                {updateProductMutation.isPending
                  ? "Memperbarui..."
                  : "Update Produk"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification Dinamis */}
      {toastMessage && (
        <div className="fixed right-3 top-3 z-50 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-600 px-4 py-3 text-white shadow-lg transition-all duration-300">
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}

      {/* Daftar Produk */}
      {isLoadingProduct ? (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-[pulse_0.5s_ease-in-out_infinite] rounded-full border-4 border-blue-400"></div>
        </div>
      ) : isErrorProduct ? (
        <div className="flex min-h-screen items-center justify-center">
          <p className="animate-pulse text-2xl font-medium text-red-500">
            Something Error..
          </p>
        </div>
      ) : isSuccessProduct ? (
        <div className="container mx-auto grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {ProductData?.map((prod) => (
            <div
              key={prod.id}
              className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div
                onClick={() => setProductDetail(prod.id)}
                className="mb-3 flex h-44 w-full cursor-pointer items-center justify-center overflow-hidden p-2"
              >
                <Image
                  width={150}
                  height={150}
                  src={prod.image}
                  alt={prod.title}
                  className="h-full w-auto object-contain transition-transform duration-300 ease-out hover:scale-105"
                />
              </div>
              <div>
                <h2 className="line-clamp-1 text-sm font-medium text-gray-800">
                  {prod.title}
                </h2>
                <p className="mt-1 font-semibold text-blue-600">
                  ${prod.price}
                </p>

                {/* Tombol Edit & Delete pada Kartu */}
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => setEditingProduct(prod)}
                    className="flex-1 rounded-lg bg-amber-400 py-1.5 text-xs font-medium text-white hover:bg-amber-500"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(prod.id)}
                    disabled={
                      deleteProductMutation.isPending &&
                      deleteProductMutation.variables === prod.id
                    }
                    className="flex-1 rounded-lg bg-red-500 py-1.5 text-xs font-medium text-white hover:bg-red-600 disabled:bg-gray-400"
                  >
                    {deleteProductMutation.isPending &&
                    deleteProductMutation.variables === prod.id
                      ? "..."
                      : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Modal Detail Produk */}
      {productDetail !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-500/40 p-4">
          <div className="relative flex w-1/2 max-w-md flex-col items-center rounded-xl bg-white p-6 shadow-xl">
            <button
              className="absolute right-4 top-3 font-bold text-gray-500 hover:cursor-pointer hover:text-blue-900"
              onClick={() => setProductDetail(null)}
            >
              X
            </button>

            {isLoadingDetail ? (
              <p className="py-10 text-gray-500">Memuat detail produk...</p>
            ) : (
              ProductDetailData && (
                <div className="flex flex-col items-center justify-center">
                  <div className="mb-4 flex h-48 w-full items-center justify-center">
                    <Image
                      width={150}
                      height={150}
                      src={ProductDetailData.image}
                      alt={ProductDetailData.title}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="w-full space-y-2">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {ProductDetailData.title}
                    </h3>
                    <p className="text-xs font-extralight text-gray-400">
                      {ProductDetailData.description}
                    </p>
                    <p className="mt-2 text-xl font-bold text-blue-600">
                      ${ProductDetailData.price}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

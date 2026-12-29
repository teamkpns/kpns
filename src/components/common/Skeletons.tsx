'use client';

import React from 'react';

export function PortalShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col pb-20 lg:pb-8 animate-pulse">
      {/* Header skeleton */}
      <div className="h-16 bg-white border-b border-gray-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gray-200" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-24 rounded bg-gray-200" />
            <div className="h-2.5 w-36 rounded bg-gray-100 hidden sm:block" />
          </div>
        </div>
        <div className="hidden md:flex items-center gap-5">
          <div className="h-3 w-12 rounded bg-gray-200" />
          <div className="h-3 w-16 rounded bg-gray-200" />
          <div className="h-3 w-16 rounded bg-gray-200" />
          <div className="h-3 w-16 rounded bg-gray-200" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-20 rounded-full bg-gray-200 hidden sm:block" />
          <div className="h-9 w-9 rounded-full bg-gray-200" />
        </div>
      </div>

      {/* Main shell skeleton */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Desktop Sidebar skeleton */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-4">
              <div className="p-3.5 rounded-xl bg-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-28 rounded bg-gray-200" />
                  <div className="h-2.5 w-20 rounded bg-gray-200/80" />
                </div>
              </div>
              <div className="space-y-2 pt-1">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="h-10 rounded-xl bg-gray-100" />
                ))}
              </div>
            </div>
          </aside>

          {/* Content skeleton */}
          <section className="col-span-1 lg:col-span-9 space-y-5">
            <div className="space-y-2 pb-2">
              <div className="h-3 w-32 rounded bg-gray-200" />
              <div className="h-7 w-56 rounded-lg bg-gray-200" />
              <div className="h-3 w-72 max-w-full rounded bg-gray-100" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-3xl p-5 border border-gray-100 space-y-3"
                >
                  <div className="h-2.5 w-20 rounded bg-gray-200" />
                  <div className="h-7 w-16 rounded-lg bg-gray-200" />
                  <div className="h-2.5 w-24 rounded bg-gray-100" />
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 space-y-4">
              <div className="h-5 w-40 rounded bg-gray-200" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-2xl bg-gray-100" />
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export function ActivityPostsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden"
        >
          <div className="h-48 bg-gray-200" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-24 rounded bg-gray-200" />
            <div className="h-5 w-3/4 rounded-lg bg-gray-200" />
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-gray-100" />
              <div className="h-3 w-5/6 rounded bg-gray-100" />
              <div className="h-3 w-2/3 rounded bg-gray-100" />
            </div>
            <div className="flex gap-2 pt-2">
              <div className="h-8 w-8 rounded-full bg-gray-200" />
              <div className="h-8 w-8 rounded-full bg-gray-200" />
              <div className="h-8 w-8 rounded-full bg-gray-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DuesPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Total Due card skeleton */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 flex items-center justify-between gap-3">
        <div className="space-y-2.5 flex-1">
          <div className="h-4 w-36 rounded-full bg-gray-200" />
          <div className="h-3 w-20 rounded bg-gray-200" />
          <div className="h-9 w-40 rounded-lg bg-gray-200" />
          <div className="h-3 w-56 max-w-full rounded bg-gray-100" />
        </div>
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gray-200 shrink-0" />
      </div>

      {/* Filters & table/cards skeleton */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="h-9 w-full sm:w-48 rounded-xl bg-gray-200" />
          <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
            <div className="h-10 sm:h-9 w-full sm:w-60 rounded-xl bg-gray-100" />
            <div className="grid grid-cols-2 sm:flex gap-2">
              <div className="h-10 sm:h-9 w-full sm:w-36 rounded-xl bg-gray-100" />
              <div className="h-10 sm:h-9 w-full sm:w-28 rounded-xl bg-gray-100" />
            </div>
          </div>
        </div>

        {/* Tabs bar skeleton */}
        <div className="flex gap-4 border-b border-gray-100 pb-3">
          <div className="h-5 w-32 sm:w-48 rounded bg-gray-200" />
          <div className="h-5 w-32 sm:w-52 rounded bg-gray-100" />
        </div>

        {/* Mobile card skeletons */}
        <div className="block lg:hidden space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-gray-50 rounded-2xl p-4 border border-gray-200/70 space-y-3"
            >
              <div className="flex justify-between gap-3">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-36 rounded bg-gray-200" />
                  <div className="h-3 w-28 rounded bg-gray-200/80" />
                </div>
                <div className="h-6 w-20 rounded-lg bg-gray-200 shrink-0" />
              </div>
              <div className="h-10 w-full rounded-xl bg-gray-200" />
            </div>
          ))}
        </div>

        {/* Desktop row skeletons */}
        <div className="hidden lg:block space-y-3">
          <div className="h-10 rounded-xl bg-gray-100" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-gray-50 border border-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TransactionsPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* 3 summary metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 flex items-center justify-between gap-3"
          >
            <div className="space-y-2 flex-1">
              <div className="h-3 w-28 rounded bg-gray-200" />
              <div className="h-8 w-24 rounded-lg bg-gray-200" />
              <div className="h-2.5 w-36 rounded bg-gray-100" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gray-200 shrink-0" />
          </div>
        ))}
      </div>

      {/* Tabs + table skeleton */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-6 space-y-4">
        <div className="flex gap-4 border-b border-gray-100 pb-3">
          <div className="h-5 w-44 rounded bg-gray-200" />
          <div className="h-5 w-48 rounded bg-gray-100" />
        </div>
        <div className="flex flex-col sm:flex-row justify-between gap-3">
          <div className="h-10 w-full sm:w-72 rounded-xl bg-gray-100" />
          <div className="h-10 w-full sm:w-44 rounded-xl bg-gray-100" />
        </div>
        <div className="space-y-3 pt-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-gray-50 border border-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-white rounded-3xl p-6 border border-gray-100 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-gray-200 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-5 w-44 rounded bg-gray-200" />
          <div className="h-3 w-32 rounded bg-gray-100" />
        </div>
      </div>
      <div className="bg-white rounded-3xl p-6 border border-gray-100 space-y-4">
        <div className="flex gap-4 border-b border-gray-100 pb-3">
          <div className="h-5 w-24 rounded bg-gray-200" />
          <div className="h-5 w-24 rounded bg-gray-100" />
          <div className="h-5 w-24 rounded bg-gray-100" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-24 rounded bg-gray-200" />
              <div className="h-10 rounded-xl bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SubmissionSuccessSkeleton() {
  return (
    <div className="max-w-xl mx-auto py-8 px-4 w-full animate-pulse">
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 space-y-6">
        <div className="w-20 h-20 rounded-full bg-gray-200 mx-auto" />
        <div className="space-y-2.5 flex flex-col items-center">
          <div className="h-5 w-36 rounded-full bg-gray-200" />
          <div className="h-7 w-64 max-w-full rounded-lg bg-gray-200" />
          <div className="h-4 w-72 max-w-full rounded bg-gray-100" />
        </div>
        <div className="h-28 rounded-2xl bg-gray-100" />
        <div className="h-24 rounded-2xl bg-gray-50 border border-gray-100" />
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <div className="h-11 w-full sm:w-36 rounded-xl bg-gray-200" />
          <div className="h-11 w-full sm:w-36 rounded-xl bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

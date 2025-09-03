"use client";

import React, { useState, useEffect } from "react";
import { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Button } from "@nextui-org/react";
import { Earth } from 'lucide-react';
import { useLanguage } from "@/context/LanguageContext";

function CountryDropdown() {
  const { toggleLanguage, language } = useLanguage();

  const items = [
    {
      key: "en",
      label: "English",
    },
    {
      key: "ar",
      label: "العربية",
    },
  ];

  const [selectedItem, setSelectedItem] = useState<{ key: string; label: string; } | null>(
    () => {
      if (typeof window !== "undefined") {
        return (
          items.find((item) => item.key === localStorage.getItem("selectedLanguage")) || items[0]
        );
      }
      return items[0]; // fallback when running on the server
    }
  );

  useEffect(() => {
    if (selectedItem) {
      localStorage.setItem("selectedLanguage", selectedItem.key);
    }
  }, [selectedItem]);

  return (
    <Dropdown>
      <DropdownTrigger>
        <Button
          disableRipple
          isLoading={false}
          variant="light"
          className="outline-none p-0 min-w-0"
        >
          <div className="navbar-country-dropdown flex items-center">
            <div className="flex flex-col text-left">
              <div className="navbar-country-name text-xs font-medium text-text-primary">
                <Earth />
              </div>
            </div>
          </div>
        </Button>
      </DropdownTrigger>
      <DropdownMenu
        aria-label="Dynamic Actions"
        items={items}
        onAction={(key) => {
          const selected = items.find((item) => item.key === key);
          if (selected) {
            setSelectedItem(selected);
            toggleLanguage(selected.key as typeof language);
          }
        }}
        className="p-0 bg-foreground w-[150px] shadow-dropdown rounded-md overflow-visible"
      >
        {(item: { key: string; label: string; }) => (
          <DropdownItem
            key={item.key}
            className={`p-3 text-sm text-text-primary hover:text-primary hover:bg-backdrop ${
              language === item.key ? "font-bold bg-backdrop" : ""
            }`}
          >
            {item.label}
          </DropdownItem>
        )}
      </DropdownMenu>
    </Dropdown>
  );
}

export default CountryDropdown;

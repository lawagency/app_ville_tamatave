"use client";

import { Car, User, Users } from "lucide-react";

interface TypeSelectorProps {
  selectedType: "chauffeur" | "vehicule" | "proprietaire" | null;
  onSelect: (type: "chauffeur" | "vehicule" | "proprietaire") => void;
}

export default function TypeSelector({ selectedType, onSelect }: TypeSelectorProps) {
  const options = [
    {
      type: "chauffeur" as const,
      label: "Chauffeur",
      icon: User,
      description: "Lié à un chauffeur",
    },
    {
      type: "vehicule" as const,
      label: "Véhicule",
      icon: Car,
      description: "Lié à un véhicule",
    },
    {
      type: "proprietaire" as const,
      label: "Propriétaire",
      icon: Users,
      description: "Lié à un propriétaire",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {options.map((option) => {
        const Icon = option.icon;
        const isSelected = selectedType === option.type;
        return (
          <button
            key={option.type}
            type="button"
            onClick={() => onSelect(option.type)}
            className={`flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all text-center ${
              isSelected
                ? "bg-primary/10 border-primary text-primary"
                : "bg-surface border-border hover:border-primary/50 text-text-muted hover:text-text-main"
            }`}
            aria-pressed={isSelected}
          >
            <div className={`p-3 rounded-full ${isSelected ? "bg-primary/20" : "bg-background"}`}>
              <Icon className="size-8" />
            </div>
            <div>
              <div className="text-base font-bold">{option.label}</div>
              <div className="text-xs mt-1 opacity-80">{option.description}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

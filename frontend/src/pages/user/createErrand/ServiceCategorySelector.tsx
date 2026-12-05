import type { CreateErrandForm } from "./types";
import { t } from "../../../i18n";
import motorbike from "../../../assets/icons/motorbike.svg";
import package_check_primary from "../../../assets/icons/package_check_primary.svg";

type ServiceCategorySelectorProps = {
  readonly value: CreateErrandForm["type"];
  readonly onChange: (type: CreateErrandForm["type"]) => void;
};

const categories = [
  {
    value: "object_transport" as const,
    label: t.user.send,
    description: t.user.objectTransport,
  },
  {
    value: "trip" as const,
    label: t.user.trip,
    description: t.user.tripDescription,
  },
];

export const ServiceCategorySelector = ({
  value,
  onChange,
}: ServiceCategorySelectorProps) => {
  const selectedValue = value === "trip" ? "trip" : "object_transport";

  return (
    <fieldset className="w-fit">
      <div className="gap-xxs flex w-fit">
        {categories.map((category) => {
          const isSelected = selectedValue === category.value;
          const descriptionId = `service-category-${category.value}-description`;

          return (
            <div
              key={category.value}
              className=" flex flex-row w-fit cursor-pointer gap-xxs"
            >
              <span
                id={descriptionId}
                className="font-body text-nowrap flex flex-row gap-xs items-center w-fit text-caption text-steel"
              >
                {category.description}
              </span>
              <label
                key={category.value}
                className={`flex  w-fit p-xs cursor-pointer flex-col justify-center  border rounded-full  transition-colors duration-150 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary ${
                  isSelected
                    ? "border-primary bg-cream"
                    : "border-hairline-strong bg-canvas"
                }`}
              >
                <input
                  type="radio"
                  name="service-category"
                  value={category.value}
                  checked={isSelected}
                  onChange={() => onChange(category.value)}
                  aria-describedby={descriptionId}
                  className="sr-only"
                />
                <span
                  id={descriptionId}
                  className="font-body flex flex-row gap-sm items-center w-fit "
                >
                  <img
                    src={
                      category.value === "trip"
                        ? motorbike
                        : package_check_primary
                    }
                    alt=""
                    aria-hidden="true"
                    className="h-3 w-3"
                  />
                </span>
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
};

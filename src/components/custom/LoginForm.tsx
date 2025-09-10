"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { getRandomInt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";
import { IoMdRefresh } from "react-icons/io";
import { IoEye, IoEyeOff } from "react-icons/io5";
import { useLanguage } from "@/context/LanguageContext";
import toast from "react-hot-toast";
import { Translations } from "@/types/translations";

interface ApiResponse {
  token?: string;
  user?: {
    employeename?: {
      firsteng?: string;
      firstarb?: string;
    };
    employeenumber?: string;
    scheduledgeocoordinates?: string;
    radius?: number;
    isGeofence?: boolean;
    email?: string;
    lastTransaction?: string;
    [key: string]: string | number | boolean | object | undefined;
  };
}

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { translations } = useLanguage();
  
  // Use centralized type - no more 'any' types needed!
  const t = useMemo(() => translations || {} as Partial<Translations>, [translations]);
  const toastT = useMemo(
    () => t.toastNotifications || {} as Partial<Translations["toastNotifications"]>,
    [t.toastNotifications]
  );
  const buttonsT = useMemo(
    () => (t.buttons || {}) as Partial<Translations["buttons"]>,
    [t.buttons]
  );

  // Create dynamic form schema with translations
  const formSchema = useMemo(() => z.object({
    username: z.string().min(1, { message: t.error_username || "Username is required." }).max(100),
    password: z.string().min(1, { message: t.error_password || "Password is required." }).max(100),
    captcha_result: z.string().min(1, { message: t.error_captcha || "CAPTCHA is invalid, please try again!" }),
    captcha_1: z.number(),
    captcha_2: z.number(),
    remember_me: z.boolean().default(false),
  }), [t.error_username, t.error_password, t.error_captcha]);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onSubmit",
    defaultValues: {
      username: "",
      password: "",
      captcha_result: "",
      captcha_1: 0,
      captcha_2: 0,
      remember_me: false,
    },
  });
  
  const router = useRouter();

  useEffect(() => {
    form.setValue("captcha_1", getRandomInt(1, 9));
    form.setValue("captcha_2", getRandomInt(1, 9));
  
    const storedUsername = localStorage.getItem("rememberedUsername");
    const remembered = localStorage.getItem("rememberMe") === "true";
  
    if (storedUsername && remembered) {
      form.setValue("username", storedUsername);
      form.setValue("remember_me", true);
    }
  }, [form]); 
  
  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (isSubmitting) return;
    
    if (values.captcha_1 + values.captcha_2 !== Number(values.captcha_result)) {
      form.setError("captcha_result", { 
        type: "custom", 
        message: t.error_captcha_incorrect || "Incorrect Captcha Result" 
      });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      login: values.username,
      password: values.password,
      rememberMe: values.remember_me
    };

    try {
      const response = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: ApiResponse = await response.json();
      console.log("Login User Data:", data);

      form.clearErrors();

      if (response.ok) {
        toast.success(toastT.login_success || "Login successful!");

        if (data.token) {
          localStorage.setItem("authToken", data.token);
        }

        localStorage.setItem("login-time", Date.now().toString());

        const { employeename: nameObj, ...otherUserData } = data.user || {};
        
        const userData = {
          employeename: nameObj?.firsteng || nameObj?.firstarb || values.username,
          username: values.username,
          employeenumber: data.user?.employeenumber,
          scheduledgeocoordinates: data.user?.scheduledgeocoordinates,
          radius: data.user?.radius,
          isGeofence: data.user?.isGeofence,
          email: data.user?.email,
          lastTransaction: data.user?.lastTransaction,
          fullNameObject: nameObj,
          ...otherUserData
        };
        localStorage.setItem("userData", JSON.stringify(userData));

        if (values.remember_me) {
          localStorage.setItem("rememberedUsername", values.username);
          localStorage.setItem("rememberMe", "true");
        } else {
          localStorage.removeItem("rememberedUsername");
          localStorage.setItem("rememberMe", "false");
        }

        form.reset();
        
        setTimeout(() => {
          router.replace("/dashboard");
        }, 100);
      } else {
        toast.error(toastT.login_error || "Login failed.");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error(toastT.server_not_reachable || "Server not reachable.");
    } finally {
      setIsSubmitting(false);
    }
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input 
                  placeholder={t.placeholder_username || "Enter your username"} 
                  type="text" 
                  {...field} 
                  disabled={isSubmitting} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="relative">
                <FormControl>
                  <Input
                    placeholder={t.placeholder_password || "Enter your password"}
                    type={showPassword ? "text" : "password"}
                    {...field}
                    className="pr-10"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <button
                  type="button"
                  className="absolute right-3 top-3 text-primary"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <IoEyeOff className="w-5 h-5" /> : <IoEye className="w-5 h-5" />}
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="captcha_result"
          render={({ field }) => (
            <FormItem>
              <div className="flex justify-between items-center mb-3">
                <div className="flex justify-center items-center gap-4 text-sm">
                  <div className="border border-border-grey rounded-lg flex items-center justify-center w-10 h-10">
                    <h1 className="">{form.watch("captcha_1") ?? "0"}</h1>
                  </div>
                  <h1>+</h1>
                  <div className="border border-border-grey rounded-lg flex items-center justify-center w-10 h-10">
                    <h1>{form.watch("captcha_2") ?? "0"}</h1>
                  </div>
                </div>
                <IoMdRefresh
                  onClick={() => {
                    if (!isSubmitting) {
                      form.setValue("captcha_1", getRandomInt(1, 9));
                      form.setValue("captcha_2", getRandomInt(1, 9));
                      form.setValue("captcha_result", "");
                    }
                  }}
                  className={`text-primary text-2xl cursor-pointer mr-3 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Refresh captcha"
                />
              </div>
              <FormControl>
                <Input 
                  placeholder={t.placeholder_captcha || "Enter captcha"} 
                  type="number" 
                  min="0" 
                  {...field} 
                  disabled={isSubmitting} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center justify-between">
          <FormField
            control={form.control}
            name="remember_me"
            render={({ field }) => (
              <FormItem className="my-0">
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="remember_me"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting}
                    />
                    <FormLabel htmlFor="remember_me" className="text-sm text-secondary font-semibold">
                      {t.remember_me || "Remember me"}
                    </FormLabel>
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" size={"lg"} className="w-full mx-auto my-5" disabled={isSubmitting}>
          {isSubmitting 
            ? (buttonsT.logging_in || "Logging in...") 
            : (buttonsT.login || "Login")
          }
        </Button>
      </form>
    </Form>
  );
}

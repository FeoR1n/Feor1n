// Copyright (c) 2026 Keeleycenc.
// Licensed under the MIT License.
// See LICENSE file in the project root for full license information.

using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using OurStory.Web.Infrastructure;

namespace OurStory.Web.Pages;

/// <summary>
/// 所有状态码都落到这里。
///
/// 404 使用站点导航，其余状态码使用独立的错误提示。
/// </summary>
public class ErrorModel : PageModel {
    /// <summary>
    /// 获取或设置 Code
    /// </summary>
    public int Code { get; private set; } = 500;

    /// <summary>
    /// 处理 GET 请求
    /// </summary>
    public IActionResult OnGet(int? code) {
        Code = code is >= 400 and < 600 ? code.Value : 500;
        Response.StatusCode = Code;

        if (Code == 404) {
            return Page();
        }

        return Partial("_ExceptionDocument", new ExceptionDocumentModel(Code, Describe(Code)));
    }

    private static string Describe(int code) => code switch {
        400 => "请检查填写的内容后重新提交。",
        401 => "请先登录，再打开这个页面。",
        403 => "当前账号无权访问这个页面。",
        500 => "页面加载失败，请稍后重试。",
        503 => "服务暂时不可用，请稍后重试。",
        _ => "请返回上一页后重试。"
    };
}
